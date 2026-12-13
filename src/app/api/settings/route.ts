import { NextResponse, type NextRequest } from 'next/server';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import { requireActor, scopeStateForActor } from '@/lib/rbac';
import { parseJsonObject, sanitizeSettingsPatch } from '@/lib/security';

export async function PATCH(request: NextRequest) {
  try {
    const parsed = await parseJsonObject(request);
    if (parsed.error) return parsed.error;
    const body = parsed.data;
    const state = await getStoreState();

    if (typeof body.notifAllRead === 'boolean' && !body.patch) {
      const auth = requireActor(request, state, 'backoffice');
      if (auth.errorResponse) return auth.errorResponse;
      state.notifAllRead = body.notifAllRead;
      const nextState = await saveStoreState(state);
      return NextResponse.json({
        success: true,
        state: scopeStateForActor(nextState, auth.actor),
      });
    }

    const auth = requireActor(request, state, 'edit_settings');
    if (auth.errorResponse) return auth.errorResponse;
    const { actor } = auth;
    const session = actor.session;

    if (!body.patch || typeof body.patch !== 'object' || Array.isArray(body.patch)) {
      return NextResponse.json({ error: 'Objet patch requis.' }, { status: 400 });
    }

    const { patch, error } = sanitizeSettingsPatch(body.patch as Record<string, unknown>);
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    const logSummary =
      typeof body.logSummary === 'string' ? body.logSummary.trim().slice(0, 80) : 'Plateforme';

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

    return NextResponse.json({
      success: true,
      state: scopeStateForActor(nextState, actor),
    });
  } catch {
    return NextResponse.json({ error: 'Impossible de sauvegarder les paramètres.' }, { status: 400 });
  }
}
