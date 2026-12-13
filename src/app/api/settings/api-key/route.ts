import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Authentification administrateur requise.' }, { status: 401 });
  }

  const state = await getStoreState();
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
    state: nextState,
  });
}
