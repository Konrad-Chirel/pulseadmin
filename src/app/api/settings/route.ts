import { NextResponse, type NextRequest } from 'next/server';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import { requireActor } from '@/lib/rbac';
import type { PlatformSettings } from '@/types/pulseadmin';

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const state = await getStoreState();

    if (typeof body.notifAllRead === 'boolean' && !body.patch) {
      const auth = requireActor(request, state, 'backoffice');
      if (auth.errorResponse) return auth.errorResponse;
      state.notifAllRead = body.notifAllRead;
      const nextState = await saveStoreState(state);
      return NextResponse.json({ success: true, state: nextState });
    }

    const auth = requireActor(request, state, 'edit_settings');
    if (auth.errorResponse) return auth.errorResponse;
    const session = auth.actor.session;

    const patch = (body.patch || {}) as Partial<PlatformSettings>;
    const logSummary = typeof body.logSummary === 'string' ? body.logSummary : 'Plateforme';

    state.settings = {
      ...state.settings,
      ...patch,
      authMethods: {
        ...state.settings.authMethods,
        ...(patch.authMethods || {}),
      },
      security: {
        ...state.settings.security,
        ...(patch.security || {}),
      },
      notifications: {
        ...state.settings.notifications,
        ...(patch.notifications || {}),
      },
    };

    const log = createActivityLog(session, {
      verb: 'a mis à jour les paramètres',
      targetName: logSummary,
      subtitle: `${state.settings.productName} · Configuration enregistrée`,
      category: 'Paramètres',
      changeFrom: 'Configuration précédente',
      changeTo: 'Enregistrée',
    });

    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    const nextState = await saveStoreState(state);

    return NextResponse.json({ success: true, state: nextState });
  } catch {
    return NextResponse.json({ error: 'Impossible de sauvegarder les paramètres.' }, { status: 400 });
  }
}
