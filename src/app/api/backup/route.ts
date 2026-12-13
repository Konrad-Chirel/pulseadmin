import { NextResponse, type NextRequest } from 'next/server';
import { createActivityLog, getStoreState, nowTimeString, saveStoreState } from '@/lib/db';
import { requireActor } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// POST-only + Super Admin only: prevents cross-site GET CSRF and over-privileged data dumps
export async function POST(request: NextRequest) {
  try {
    const state = await getStoreState();
    const auth = requireActor(request, state, 'super_admin');
    if (auth.errorResponse) return auth.errorResponse;
    const session = auth.actor.session;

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
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        'Content-Disposition': `attachment; filename="pulseadmin-sauvegarde-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Service temporairement indisponible.' }, { status: 503 });
  }
}
