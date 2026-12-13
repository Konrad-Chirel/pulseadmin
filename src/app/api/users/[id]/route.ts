import { NextResponse, type NextRequest } from 'next/server';
import { generateJti, getOriginFromRequest, signToken } from '@/lib/auth';
import { createActivityLog, getStoreState, nowTimeString, saveStoreState } from '@/lib/db';
import {
  checkEmailRateLimit,
  sendDirectUserEmail,
  sendPasswordResetEmail,
} from '@/lib/email';
import { isProtectedSuperAdminTarget, requireActor, scopeStateForActor } from '@/lib/rbac';
import { ALLOWED_USER_STATUSES, parseJsonObject } from '@/lib/security';
import type { UserPlan, UserStatus } from '@/types/pulseadmin';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const parsed = await parseJsonObject(request);
    if (parsed.error) return parsed.error;
    const body = parsed.data;
    const action = typeof body.action === 'string' ? body.action : '';
    const state = await getStoreState();

    const requiredPerm = action === 'change_role' ? 'change_roles' : 'toggle_user_status';
    const auth = requireActor(request, state, requiredPerm);
    if (auth.errorResponse) return auth.errorResponse;
    const { actor } = auth;
    const session = actor.session;

    const target = state.users.find((u) => u.id === id);
    if (!target) {
      return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 });
    }

    // Block ALL actions targeting a protected Super Admin account for non-Super-Admins (including reset_password & send_email)
    if (!actor.isSuperAdmin && isProtectedSuperAdminTarget(target)) {
      return NextResponse.json(
        { error: 'Seul un Super administrateur peut agir sur ce compte protégé.' },
        { status: 403 }
      );
    }

    if (action === 'change_role' && body.roleId === 'super_admin' && !actor.isSuperAdmin) {
      return NextResponse.json(
        { error: 'Seul un Super administrateur peut attribuer le rôle Super admin.' },
        { status: 403 }
      );
    }

    const t = nowTimeString();

    if (action === 'toggle_lock') {
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
      const previousStatus = target.status;
      const nextStatus: UserStatus = previousStatus === 'Suspendu' ? 'Actif' : 'Suspendu';

      state.users = state.users.map((u) =>
        u.id === id
          ? {
              ...u,
              status: nextStatus,
              sessionVersion:
                nextStatus === 'Suspendu' ? (u.sessionVersion ?? 0) + 1 : u.sessionVersion,
              recentEvents: [
                {
                  title:
                    nextStatus === 'Suspendu'
                      ? `Compte suspendu par ${session.name}`
                      : `Compte réactivé par ${session.name}`,
                  detail: reason || 'Action manuelle depuis PulseAdmin',
                  time: `Aujourd'hui · ${t}`,
                },
                ...u.recentEvents,
              ],
            }
          : u
      );

      const log = createActivityLog(session, {
        verb: nextStatus === 'Suspendu' ? 'a suspendu le compte de' : 'a réactivé le compte de',
        targetName: target.name,
        subtitle: `${target.email}${reason ? ` · Motif : ${reason}` : ''}`,
        category: 'Comptes',
        changeFrom: previousStatus,
        changeTo: nextStatus,
        reason: reason || (nextStatus === 'Suspendu' ? 'Suspension manuelle' : 'Réactivation manuelle'),
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({
        success: true,
        previousStatus,
        nextStatus,
        state: scopeStateForActor(nextState, actor),
      });
    }

    if (action === 'restore_status') {
      const status = body.status as UserStatus;
      if (typeof status !== 'string' || !ALLOWED_USER_STATUSES.has(status)) {
        return NextResponse.json({ error: 'Statut utilisateur invalide.' }, { status: 400 });
      }
      const prev = target.status;
      state.users = state.users.map((u) =>
        u.id === id
          ? {
              ...u,
              status,
              sessionVersion: status === 'Suspendu' ? (u.sessionVersion ?? 0) + 1 : u.sessionVersion,
            }
          : u
      );
      const log = createActivityLog(session, {
        verb: 'a annulé le changement de statut de',
        targetName: target.name,
        subtitle: `Retour au statut ${status}`,
        category: 'Comptes',
        changeFrom: prev,
        changeTo: status,
        reason: 'Annulation rapide depuis la notification',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({ success: true, state: scopeStateForActor(nextState, actor) });
    }

    if (action === 'approve') {
      if (target.status !== 'En attente') {
        return NextResponse.json(
          { error: 'Seul un compte en attente de validation peut être approuvé.' },
          { status: 400 }
        );
      }
      const previousStatus = target.status;
      state.users = state.users.map((u) =>
        u.id === id
          ? {
              ...u,
              status: 'Actif',
              recentEvents: [
                {
                  title: `Compte approuvé par ${session.name}`,
                  detail: `Statut passé de ${previousStatus} à Actif`,
                  time: `Aujourd'hui · ${t}`,
                },
                ...u.recentEvents,
              ],
            }
          : u
      );
      const log = createActivityLog(session, {
        verb: "a validé l'inscription de",
        targetName: target.name,
        subtitle: `${target.email} · Accès complet activé`,
        category: 'Comptes',
        changeFrom: previousStatus,
        changeTo: 'Actif',
        reason: 'Validation manuelle par un administrateur',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({
        success: true,
        previousStatus,
        state: scopeStateForActor(nextState, actor),
      });
    }

    if (action === 'change_role') {
      const roleId = typeof body.roleId === 'string' ? body.roleId : '';
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
      const nextRole = state.roles.find((r) => r.id === roleId);
      if (!nextRole) {
        return NextResponse.json({ error: 'Rôle introuvable.' }, { status: 404 });
      }
      const prevRoleLabel = target.roleLabel;
      state.users = state.users.map((u) =>
        u.id === id
          ? {
              ...u,
              roleId: nextRole.id,
              roleLabel: nextRole.name,
              sessionVersion: (u.sessionVersion ?? 0) + 1,
            }
          : u
      );
      const log = createActivityLog(session, {
        verb: 'a modifié le rôle de',
        targetName: target.name,
        suffix: `en ${nextRole.name}`,
        subtitle: `${target.email} · Permissions mises à jour`,
        category: 'Rôles',
        changeFrom: prevRoleLabel,
        changeTo: nextRole.name,
        reason: reason || `Attribution du rôle ${nextRole.name}`,
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({
        success: true,
        roleName: nextRole.name,
        state: scopeStateForActor(nextState, actor),
      });
    }

    if (action === 'change_plan') {
      const plan = body.plan as UserPlan;
      if (plan !== 'Free' && plan !== 'Pro' && plan !== 'Team') {
        return NextResponse.json({ error: 'Forfait invalide.' }, { status: 400 });
      }
      const prevPlan = target.plan;
      state.users = state.users.map((u) =>
        u.id === id
          ? {
              ...u,
              plan,
              recentEvents: [
                {
                  title: `Plan modifié (${prevPlan} → ${plan})`,
                  detail: `Effectué par ${session.name}`,
                  time: `Aujourd'hui · ${t}`,
                },
                ...u.recentEvents,
              ],
            }
          : u
      );
      const log = createActivityLog(session, {
        verb: 'a changé le plan de',
        targetName: target.name,
        suffix: `vers ${plan}`,
        subtitle: `${target.email} · Ancien plan : ${prevPlan}`,
        category: 'Comptes',
        changeFrom: prevPlan,
        changeTo: plan,
        reason: 'Mise à jour manuelle du forfait',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({ success: true, state: scopeStateForActor(nextState, actor) });
    }

    if (action === 'send_email') {
      if (!checkEmailRateLimit(`direct:${session.email}`)) {
        return NextResponse.json(
          { error: "Trop d'e-mails envoyés. Patientez une minute." },
          { status: 429 }
        );
      }
      const subject =
        typeof body.subject === 'string' && body.subject.trim()
          ? body.subject.trim().slice(0, 160)
          : `Message de l'équipe ${state.settings.productName}`;
      const message =
        typeof body.body === 'string' && body.body.trim()
          ? body.body.trim().slice(0, 2000)
          : `Bonjour ${target.name}, l'équipe ${state.settings.productName} vous contacte au sujet de votre compte.`;

      const emailResult = await sendDirectUserEmail({
        to: target.email,
        name: target.name,
        subject,
        message,
        productName: state.settings.productName,
        senderName: session.name,
      });

      state.users = state.users.map((u) =>
        u.id === id
          ? {
              ...u,
              recentEvents: [
                {
                  title: `E-mail envoyé : « ${subject} »`,
                  detail: emailResult.delivered
                    ? `Transmis via Resend · ${message.slice(0, 75)}`
                    : message.slice(0, 90),
                  time: `Aujourd'hui · ${t}`,
                },
                ...u.recentEvents,
              ],
            }
          : u
      );

      const log = createActivityLog(session, {
        verb: 'a envoyé un e-mail à',
        targetName: target.name,
        subtitle: `${target.email} · Objet : ${subject}${
          emailResult.delivered ? ' · Livré via Resend' : ''
        }`,
        category: 'Comptes',
        changeFrom: 'Contact',
        changeTo: emailResult.delivered ? 'E-mail envoyé' : 'Enregistré',
        reason: subject,
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({
        success: true,
        emailResult,
        state: scopeStateForActor(nextState, actor),
      });
    }

    if (action === 'reset_password') {
      if (!checkEmailRateLimit(`reset:${session.email}`)) {
        return NextResponse.json(
          { error: 'Trop de demandes. Patientez une minute.' },
          { status: 429 }
        );
      }
      if (target.status !== 'Actif') {
        return NextResponse.json(
          { error: 'Impossible de réinitialiser le mot de passe d’un compte non actif.' },
          { status: 400 }
        );
      }
      const token = signToken(
        { kind: 'reset', jti: generateJti(), email: target.email, userId: target.id },
        30 * 60
      );
      const origin = getOriginFromRequest(request);
      const resetUrl = `${origin}/reinitialiser?token=${encodeURIComponent(token)}`;

      const emailResult = await sendPasswordResetEmail({
        to: target.email,
        name: target.name,
        productName: state.settings.productName,
        resetUrl,
      });

      state.users = state.users.map((u) =>
        u.id === id
          ? {
              ...u,
              recentEvents: [
                {
                  title: 'Lien de réinitialisation envoyé',
                  detail: emailResult.delivered
                    ? `Envoyé via Resend par ${session.name} · Usage unique (30 min)`
                    : `Déclenché par ${session.name} · Usage unique (30 min)`,
                  time: `Aujourd'hui · ${t}`,
                },
                ...u.recentEvents,
              ],
            }
          : u
      );

      const log = createActivityLog(session, {
        verb: 'a envoyé une réinitialisation de mot de passe à',
        targetName: target.name,
        subtitle: `${target.email}${emailResult.delivered ? ' · Livré via Resend' : ''}`,
        category: 'Sécurité',
        changeFrom: 'Mot de passe actif',
        changeTo: 'Lien à usage unique envoyé',
        reason: 'Demande de réinitialisation depuis la fiche utilisateur',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      // Never leak resetUrl in JSON response (prevents credential interception by admins)
      return NextResponse.json({
        success: true,
        emailResult,
        state: scopeStateForActor(nextState, actor),
      });
    }

    return NextResponse.json({ error: 'Action utilisateur inconnue.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}
