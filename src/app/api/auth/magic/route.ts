import { NextResponse, type NextRequest } from 'next/server';
import {
  getOriginFromRequest,
  isOwnerAdminEmail,
  setSessionCookie,
  verifyToken,
  type MagicLinkTokenPayload,
} from '@/lib/auth';
import {
  consumeOneTimeToken,
  createActivityLog,
  getStoreState,
  makeInitials,
  nowTimeString,
  saveStoreState,
} from '@/lib/db';
import { hasAnyBackofficePermission, resolvePermissionsForRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const origin = getOriginFromRequest(request);
  const token = request.nextUrl.searchParams.get('token');
  const payload = verifyToken<MagicLinkTokenPayload>(token);

  if (!payload || payload.kind !== 'magic' || !payload.jti) {
    return NextResponse.redirect(new URL('/connexion?error=magic_invalid', origin));
  }

  try {
    const state = await getStoreState();
    if (!state.settings.authMethods.magicLink) {
      return NextResponse.redirect(new URL('/connexion?error=magic_disabled', origin));
    }

    const matched = state.users.find(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase()
    );
    const isOwner = isOwnerAdminEmail(payload.email);

    if (!matched || (!isOwner && matched.status !== 'Actif')) {
      return NextResponse.redirect(new URL('/connexion?error=magic_invalid', origin));
    }

    // Single-use enforcement: reject replayed magic links
    const consumed = await consumeOneTimeToken(payload.jti, payload.exp);
    if (!consumed) {
      return NextResponse.redirect(new URL('/connexion?error=magic_used', origin));
    }

    const roleId = isOwner ? 'super_admin' : matched.roleId;
    const roleObj = state.roles.find((r) => r.id === roleId);
    const roleLabel = isOwner ? 'Super admin' : roleObj?.name || matched.roleLabel;
    const permissions = resolvePermissionsForRole(roleId, state.roles, isOwner);
    const hasBackofficeAccess = hasAnyBackofficePermission(
      permissions,
      isOwner || roleId === 'super_admin'
    );

    const sessionData = {
      email: matched.email,
      name: matched.name,
      initials: matched.initials || makeInitials(matched.name),
      role: roleLabel,
      sv: matched.sessionVersion ?? 0,
    };

    const t = nowTimeString();
    state.users = state.users.map((u) =>
      u.id === matched.id
        ? {
            ...u,
            lastActive: "à l'instant",
            lastActiveMinutes: 0,
            sessionsMonth: u.sessionsMonth + 1,
            recentEvents: [
              {
                title: 'Connexion vérifiée via lien magique',
                detail: 'Jeton à usage unique validé',
                time: `Aujourd'hui · ${t}`,
              },
              ...u.recentEvents,
            ],
          }
        : u
    );

    const log = createActivityLog(sessionData, {
      verb: "s'est connecté via",
      targetName: 'Lien magique',
      subtitle: `${matched.email} · Jeton à usage unique vérifié`,
      category: 'Connexions',
      changeFrom: 'Hors ligne',
      changeTo: 'Connecté',
      reason: 'Authentification sans mot de passe validée',
    });
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    const res = NextResponse.redirect(
      new URL(hasBackofficeAccess ? '/dashboard' : '/espace-membre', origin)
    );
    setSessionCookie(res, sessionData, true, state.settings.security.sessionTimeoutHours);
    return res;
  } catch {
    return NextResponse.redirect(new URL('/connexion?error=magic_invalid', origin));
  }
}
