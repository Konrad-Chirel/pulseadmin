import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import type { UserStatus } from '@/types/pulseadmin';

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Authentification administrateur requise.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const userIds: string[] = Array.isArray(body.userIds) ? body.userIds : [];
    const action = typeof body.action === 'string' ? body.action : '';

    if (userIds.length === 0) {
      return NextResponse.json({ error: 'Aucun utilisateur sélectionné.' }, { status: 400 });
    }

    const state = await getStoreState();

    if (action === 'status') {
      const status = body.status as UserStatus;
      state.users = state.users.map((u) => (userIds.includes(u.id) ? { ...u, status } : u));
      const log = createActivityLog(session, {
        verb: status === 'Suspendu' ? 'a suspendu' : 'a activé',
        targetName: `${userIds.length} comptes sélectionnés`,
        subtitle: `Action groupée · Nouveau statut : ${status}`,
        category: 'Comptes',
        changeFrom: 'Mixte',
        changeTo: status,
        reason: 'Action groupée depuis la liste Utilisateurs',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({ success: true, state: nextState });
    }

    if (action === 'role') {
      const roleId = typeof body.roleId === 'string' ? body.roleId : '';
      const nextRole = state.roles.find((r) => r.id === roleId);
      if (!nextRole) {
        return NextResponse.json({ error: 'Rôle introuvable.' }, { status: 404 });
      }
      state.users = state.users.map((u) =>
        userIds.includes(u.id) ? { ...u, roleId: nextRole.id, roleLabel: nextRole.name } : u
      );
      const log = createActivityLog(session, {
        verb: 'a attribué le rôle',
        targetName: nextRole.name,
        suffix: `à ${userIds.length} utilisateurs`,
        subtitle: 'Action groupée sur les permissions',
        category: 'Rôles',
        changeFrom: 'Rôles variés',
        changeTo: nextRole.name,
        reason: 'Mise à jour groupée',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({ success: true, roleName: nextRole.name, state: nextState });
    }

    return NextResponse.json({ error: 'Action groupée inconnue.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}
