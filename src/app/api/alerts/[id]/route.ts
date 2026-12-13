import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { createActivityLog, getStoreState, nowTimeString, saveStoreState } from '@/lib/db';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Authentification administrateur requise.' }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const suspendAccount = Boolean(body.suspendAccount);
    const state = await getStoreState();
    const alert = state.alerts.find((a) => a.id === id);

    if (!alert) {
      return NextResponse.json({ error: 'Alerte introuvable.' }, { status: 404 });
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
    return NextResponse.json({ success: true, suspendAccount, state: nextState });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}
