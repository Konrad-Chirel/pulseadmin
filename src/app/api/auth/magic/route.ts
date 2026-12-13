import { NextResponse, type NextRequest } from 'next/server';
import {
  DEFAULT_DEMO_SESSION,
  getOriginFromRequest,
  setSessionCookie,
  verifyToken,
  type MagicLinkTokenPayload,
} from '@/lib/auth';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const origin = getOriginFromRequest(request);
  const payload = verifyToken<MagicLinkTokenPayload>(token);

  if (!payload || payload.kind !== 'magic') {
    return NextResponse.redirect(`${origin}/connexion?erreur=lien_expire`);
  }

  const state = await getStoreState();
  const matched = state.users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
  const sessionData = matched
    ? {
        email: matched.email,
        name: matched.name,
        initials: matched.initials,
        role: matched.roleLabel,
      }
    : { ...DEFAULT_DEMO_SESSION, email: payload.email };

  const log = createActivityLog(sessionData, {
    verb: "s'est connecté via",
    targetName: 'Lien magique',
    subtitle: `${payload.email} · Lien vérifié avec succès`,
    category: 'Connexions',
    changeFrom: 'Hors ligne',
    changeTo: 'Connecté',
    reason: 'Authentification sans mot de passe validée',
  });
  state.logs = [log, ...state.logs];
  state.notifAllRead = false;
  await saveStoreState(state);

  const res = NextResponse.redirect(`${origin}/`);
  setSessionCookie(res, sessionData, true);
  return res;
}
