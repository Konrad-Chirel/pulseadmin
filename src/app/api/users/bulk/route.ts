import { NextResponse, type NextRequest } from 'next/server';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import { isProtectedSuperAdminTarget, requireActor } from '@/lib/rbac';
import type { UserStatus } from '@/types/pulseadmin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const userIds: string[] = Array.isArray(body.userIds) ? body.userIds : [];
    const action = typeof body.action === 'string' ? body.action : '';

    if (userIds.length === 0) {
      return NextResponse.json({ error: 'Aucun utilisateur sélectionné.' }, { status: 400 });
    }

    const state = await getStoreState();

    if (action === 'status') {
      const auth = requireActor(request, state, 'toggle_user_status');
      if (auth.errorResponse) return auth.errorResponse;
      const { actor } = auth;
      const session = actor.session;

      const status = body.status as UserStatus;
      const eligibleIds = state.users
        .filter((u) => userIds.includes(u.id) && (actor.isSuperAdmin || !isProtectedSuperAdminTarget(u)))
        .map((u) => u.id);

      if (eligibleIds.length === 0) {
        return NextResponse.json(
          { error: 'Impossible de modifier le statut d’un Super administrateur.' },
          { status: 403 }
        );
      }

      state.users = state.users.map((u) => (eligibleIds.includes(u.id) ? { ...u, status } : u));
      const log = createActivityLog(session, {
        verb: status === 'Suspendu' ? 'a suspendu' : 'a activé',
        targetName: `${eligibleIds.length} comptes sélectionnés`,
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
      const auth = requireActor(request, state, 'change_roles');
      if (auth.errorResponse) return auth.errorResponse;
      const { actor } = auth;
      const session = actor.session;

      const roleId = typeof body.roleId === 'string' ? body.roleId : '';
      if (roleId === 'super_admin' && !actor.isSuperAdmin) {
        return NextResponse.json(
          { error: 'Seul un Super administrateur peut attribuer le rôle Super admin.' },
          { status: 403 }
        );
      }
      const nextRole = state.roles.find((r) => r.id === roleId);
      if (!nextRole) {
        return NextResponse.json({ error: 'Rôle introuvable.' }, { status: 404 });
      }
      const eligibleIds = state.users
        .filter((u) => userIds.includes(u.id) && (actor.isSuperAdmin || !isProtectedSuperAdminTarget(u)))
        .map((u) => u.id);

      if (eligibleIds.length === 0) {
        return NextResponse.json(
          { error: 'Impossible de modifier le rôle d’un Super administrateur.' },
          { status: 403 }
        );
      }

      state.users = state.users.map((u) =>
        eligibleIds.includes(u.id) ? { ...u, roleId: nextRole.id, roleLabel: nextRole.name } : u
      );
      const log = createActivityLog(session, {
        verb: 'a attribué le rôle',
        targetName: nextRole.name,
        suffix: `à ${eligibleIds.length} utilisateurs`,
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
