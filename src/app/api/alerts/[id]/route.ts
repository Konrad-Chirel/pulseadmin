import { NextResponse, type NextRequest } from 'next/server';
import { createActivityLog, getStoreState, nowTimeString, saveStoreState } from '@/lib/db';
import { isProtectedSuperAdminTarget, requireActor, scopeStateForActor } from '@/lib/rbac';
import { parseJsonObject } from '@/lib/security';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const parsed = await parseJsonObject(request);
    if (parsed.error) return parsed.error;
    const body = parsed.data;
    const suspendAccount = Boolean(body.suspendAccount);
    const state = await getStoreState();

    const auth = requireActor(
      request,
      state,
      suspendAccount ? 'toggle_user_status' : 'view_audit_logs'
    );
    if (auth.errorResponse) return auth.errorResponse;
    const { actor } = auth;
    const session = actor.session;

    const alert = state.alerts.find((a) => a.id === id);

    if (!alert) {
      return NextResponse.json({ error: 'Alerte introuvable.' }, { status: 404 });
    }

    if (suspendAccount && alert.targetUserId) {
      const targetCheck = state.users.find((u) => u.id === alert.targetUserId);
      if (targetCheck && !actor.isSuperAdmin && isProtectedSuperAdminTarget(targetCheck)) {
        return NextResponse.json(
          { error: 'Impossible de suspendre un Super administrateur.' },
          { status: 403 }
        );
      }
    }

    state.alerts = state.alerts.map((a) => (a.id === id ? { ...a, resolved: true } : a));

    if (suspendAccount && alert.targetUserId) {
      const target = state.users.find((u) => u.id === alert.targetUserId);
      if (target) {
        const prevStatus = target.status;
        const t = nowTimeString();
        state.users = state.users.map((u) =>
          u.id === target.id
            ? {
                ...u,
                status: 'Suspendu',
                sessionVersion: (u.sessionVersion ?? 0) + 1,
                recentEvents: [
                  {
                    title: `Compte suspendu par ${session.name}`,
                    detail: 'Suite à 5 tentatives de connexion échouées',
                    time: `Aujourd'hui · ${t}`,
                  },
                  ...u.recentEvents,
                ],
              }
            : u
        );
        const log = createActivityLog(session, {
          verb: 'a suspendu le compte de',
          targetName: target.name,
          subtitle: `${target.email} · Suite à 5 tentatives de connexion échouées`,
          category: 'Comptes',
          changeFrom: prevStatus,
          changeTo: 'Suspendu',
          reason: 'Suite à 5 tentatives de connexion échouées',
        });
        state.logs = [log, ...state.logs];
      }
    } else {
      const log = createActivityLog(session, {
        verb: "a ignoré l'alerte sécurité sur",
        targetName: alert.targetEmail,
        subtitle: 'Marquée comme vérifiée par un administrateur',
        category: 'Sécurité',
        changeFrom: 'Alerte active',
        changeTo: 'Ignorée',
      });
      state.logs = [log, ...state.logs];
    }

    state.notifAllRead = false;
    const nextState = await saveStoreState(state);
    return NextResponse.json({
      success: true,
      suspendAccount,
      state: scopeStateForActor(nextState, actor),
    });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}
