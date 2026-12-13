import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import { requireActor, scopeStateForActor } from '@/lib/rbac';

export async function POST(request: NextRequest) {
  try {
    const state = await getStoreState();
    const auth = requireActor(request, state, 'edit_settings');
    if (auth.errorResponse) return auth.errorResponse;
    const { actor } = auth;
    const session = actor.session;

    const prevSuffix = state.settings.apiKeySuffix || '92f1';
    const rawKey = `sk_live_${crypto.randomBytes(18).toString('hex')}`;
    const nextSuffix = rawKey.slice(-4);

    state.settings = {
      ...state.settings,
      apiKeySuffix: nextSuffix,
    };

    const log = createActivityLog(session, {
      verb: "a régénéré la clé d'accès",
      targetName: `${state.settings.productName} Production`,
      subtitle: `Nouvelle clé : sk_live_••••••••${nextSuffix}`,
      category: 'Sécurité',
      changeFrom: `••••${prevSuffix}`,
      changeTo: `••••${nextSuffix}`,
      reason: 'Rotation manuelle de la clé API Production',
    });

    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    const nextState = await saveStoreState(state);

    return NextResponse.json({
      success: true,
      apiKeySuffix: nextSuffix,
      fullKey: rawKey,
      state: scopeStateForActor(nextState, actor),
    });
  } catch {
    return NextResponse.json(
      { error: 'Service temporairement indisponible.' },
      { status: 503 }
    );
  }
}
