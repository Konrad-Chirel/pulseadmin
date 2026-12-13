import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { createActivityLog, getStoreState, nowTimeString, saveStoreState } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Authentification administrateur requise.' }, { status: 401 });
  }

  const state = await getStoreState();
  const t = nowTimeString();
  state.settings = {
    ...state.settings,
    lastBackupAt: `Aujourd'hui à ${t}`,
  };
  const log = createActivityLog(session, {
    verb: 'a exporté une sauvegarde complète de',
    targetName: state.settings.productName,
    subtitle: `${state.users.length} comptes · ${state.roles.length} rôles · ${state.logs.length} logs (JSON)`,
    category: 'Paramètres',
    changeFrom: 'Archive',
    changeTo: 'Téléchargée',
    reason: 'Export serveur depuis Paramètres > Général',
  });
  state.logs = [log, ...state.logs];
  const nextState = await saveStoreState(state);

  const backupPayload = {
    exportedAt: new Date().toISOString(),
    workspace: nextState.settings.productName,
    ...nextState,
  };

  return new NextResponse(JSON.stringify(backupPayload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="pulseadmin-sauvegarde-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
