import { NextResponse, type NextRequest } from 'next/server';
import { generateJti, getOriginFromRequest, signToken } from '@/lib/auth';
import {
  createActivityLog,
  getStoreState,
  makeInitials,
  nowTimeString,
  saveStoreState,
  todayFrDate,
} from '@/lib/db';
import { checkEmailRateLimit, sendInviteEmail } from '@/lib/email';
import { requireActor, scopeStateForActor } from '@/lib/rbac';
import {
  isEmailAllowedForDomains,
  MAX_EMAIL_LENGTH,
  parseJsonObject,
} from '@/lib/security';
import type { PlatformUser, UserPlan } from '@/types/pulseadmin';

export async function POST(request: NextRequest) {
  try {
    const state = await getStoreState();
    const auth = requireActor(request, state, 'toggle_user_status');
    if (auth.errorResponse) return auth.errorResponse;
    const { actor } = auth;
    const session = actor.session;

    const parsed = await parseJsonObject(request);
    if (parsed.error) return parsed.error;
    const body = parsed.data;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const roleId = typeof body.roleId === 'string' ? body.roleId : 'user';
    const plan: UserPlan =
      body.plan === 'Team' || body.plan === 'Pro' || body.plan === 'Free' ? body.plan : 'Pro';

    if (roleId === 'super_admin' && !actor.isSuperAdmin) {
      return NextResponse.json(
        { error: 'Seul un Super administrateur peut inviter un autre Super admin.' },
        { status: 403 }
      );
    }

    if (!name || name.length > 120) {
      return NextResponse.json({ error: 'Veuillez saisir un nom complet valide.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > MAX_EMAIL_LENGTH) {
      return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
    }

    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: 'Un compte existe déjà avec cette adresse e-mail.' },
        { status: 409 }
      );
    }

    if (
      state.settings.restrictDomains &&
      state.settings.allowedDomains.length > 0 &&
      !isEmailAllowedForDomains(email, state.settings.allowedDomains)
    ) {
      return NextResponse.json(
        {
          error: `Domaine non autorisé. Domaines acceptés : ${state.settings.allowedDomains.join(', ')}.`,
        },
        { status: 400 }
      );
    }

    if (!checkEmailRateLimit(`invite:${session.email}`)) {
      return NextResponse.json(
        { error: "Trop d'invitations envoyées. Patientez une minute." },
        { status: 429 }
      );
    }

    const role = state.roles.find((r) => r.id === roleId) || state.roles[state.roles.length - 1];
    const userId = `usr_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 6)}`;

    const inviteToken = signToken(
      {
        kind: 'invite',
        jti: generateJti(),
        userId,
        email,
        name,
        roleLabel: role.name,
        plan,
      },
      7 * 24 * 60 * 60
    );
    const origin = getOriginFromRequest(request);
    const acceptUrl = `${origin}/invitation?token=${encodeURIComponent(inviteToken)}`;

    const emailResult = await sendInviteEmail({
      to: email,
      name,
      roleName: role.name,
      plan,
      productName: state.settings.productName,
      inviterName: session.name,
      acceptUrl,
    });

    const newUser: PlatformUser = {
      id: userId,
      name,
      initials: makeInitials(name),
      email,
      roleId: role.id,
      roleLabel: role.name,
      status: 'Invité',
      plan,
      registeredAt: todayFrDate(),
      registeredIso: new Date().toISOString().slice(0, 10),
      lastActive: 'Jamais',
      lastActiveMinutes: 999999,
      country: 'France',
      device: emailResult.delivered ? 'E-mail envoyé (Resend)' : 'Invitation en attente',
      sessionsMonth: 0,
      completedCourses: 0,
      supportTickets: 0,
      recentEvents: [
        {
          title: `Invitation envoyée par ${session.name}`,
          detail: emailResult.delivered
            ? `E-mail transmis via Resend · Rôle ${role.name} · Plan ${plan}`
            : `Rôle : ${role.name} · Plan ${plan}${emailResult.warning ? ` (${emailResult.warning})` : ''}`,
          time: `Aujourd'hui · ${nowTimeString()}`,
        },
      ],
    };

    const log = createActivityLog(session, {
      verb: 'a invité',
      targetName: newUser.name,
      subtitle: `${newUser.email} · Rôle ${role.name} · Plan ${plan}${
        emailResult.delivered ? ' · E-mail envoyé' : ''
      }`,
      category: 'Comptes',
      changeFrom: 'Aucun compte',
      changeTo: 'Invité',
      reason: emailResult.delivered
        ? 'Invitation envoyée par e-mail (Resend)'
        : 'Compte invité créé (lien d’activation généré)',
    });

    state.users = [newUser, ...state.users];
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    const nextState = await saveStoreState(state);

    return NextResponse.json({
      success: true,
      user: newUser,
      acceptUrl: emailResult.delivered ? undefined : acceptUrl,
      emailResult,
      state: scopeStateForActor(nextState, actor),
    });
  } catch {
    return NextResponse.json({ error: "Impossible d'envoyer l'invitation." }, { status: 400 });
  }
}
