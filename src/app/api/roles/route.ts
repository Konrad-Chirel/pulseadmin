import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import type { RoleItem } from '@/types/pulseadmin';

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Authentification administrateur requise.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const cleanName = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim().slice(0, 200)
        : 'Rôle personnalisé créé depuis PulseAdmin.';

    if (!cleanName) {
      return NextResponse.json({ error: 'Le nom du rôle est requis.' }, { status: 400 });
    }

    const state = await getStoreState();
    const newRole: RoleItem = {
      id: `role_${Date.now().toString(36)}`,
      name: cleanName,
      description,
      icon: 'key',
      baseMemberCount: 0,
      permissions: {
        view_users: true,
        toggle_user_status: false,
        change_roles: false,
        view_audit_logs: true,
        export_csv: false,
        edit_settings: false,
      },
    };

    const log = createActivityLog(session, {
      verb: 'a créé le rôle',
      targetName: cleanName,
      subtitle: newRole.description,
      category: 'Rôles',
      changeFrom: 'Nouveau',
      changeTo: '2/6 droits',
      reason: 'Création d’un rôle sur mesure',
    });

    state.roles = [...state.roles, newRole];
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    const nextState = await saveStoreState(state);

    return NextResponse.json({ success: true, role: newRole, state: nextState });
  } catch {
    return NextResponse.json({ error: 'Impossible de créer le rôle.' }, { status: 400 });
  }
}
