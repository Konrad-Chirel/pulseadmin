import { NextResponse, type NextRequest } from 'next/server';
import {
  DEFAULT_DEMO_SESSION,
  getOriginFromRequest,
  isGoogleOAuthConfigured,
  isOwnerAdminEmail,
  OAUTH_STATE_COOKIE_NAME,
  setSessionCookie,
  verifyToken,
  type OAuthStateTokenPayload,
} from '@/lib/auth';
import {
  createActivityLog,
  getStoreState,
  makeInitials,
  nowTimeString,
  saveStoreState,
  saveUserCredential,
  todayFrDate,
} from '@/lib/db';
import { hasAnyBackofficePermission, resolvePermissionsForRole } from '@/lib/rbac';
import type { PlatformUser } from '@/types/pulseadmin';

export const dynamic = 'force-dynamic';

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
}

function clearStateCookie(res: NextResponse): void {
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function GET(request: NextRequest) {
  const origin = getOriginFromRequest(request);
  const fail = (code: string) => {
    const res = NextResponse.redirect(new URL(`/connexion?error=${encodeURIComponent(code)}`, origin));
    clearStateCookie(res);
    return res;
  };

  if (!isGoogleOAuthConfigured()) {
    return fail('google_not_configured');
  }

  const oauthError = request.nextUrl.searchParams.get('error');
  if (oauthError) {
    return fail(oauthError === 'access_denied' ? 'google_cancelled' : 'google_failed');
  }

  const code = request.nextUrl.searchParams.get('code');
  const returnedState = request.nextUrl.searchParams.get('state');
  const cookieState = request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  if (!code || !returnedState || !cookieState || returnedState !== cookieState) {
    return fail('google_state_invalid');
  }

  const parsedState = verifyToken<OAuthStateTokenPayload>(returnedState);
  if (!parsedState || parsedState.kind !== 'oauth_state') {
    return fail('google_state_invalid');
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenBody = new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenBody.toString(),
    });
    if (!tokenRes.ok) {
      return fail('google_token_error');
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return fail('google_token_error');
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      return fail('google_profile_error');
    }

    const profile = (await profileRes.json()) as GoogleUserInfo;
    const rawEmail = typeof profile.email === 'string' ? profile.email.trim().toLowerCase() : '';
    if (!rawEmail || profile.email_verified === false) {
      return fail('google_email_unverified');
    }

    const state = await getStoreState();
    if (!state.settings.authMethods.googleOAuth) {
      return fail('google_disabled');
    }

    const t = nowTimeString();
    const displayName = (profile.name || rawEmail.split('@')[0]).trim();
    const ownerAdmin = isOwnerAdminEmail(rawEmail);
    const matchedUser = state.users.find((u) => u.email.toLowerCase() === rawEmail);

    if (matchedUser) {
      if (!ownerAdmin && matchedUser.status === 'Suspendu') {
        return fail('account_suspended');
      }
      if (!ownerAdmin && matchedUser.status === 'En attente') {
        return fail('account_pending');
      }

      const resolvedRoleId = ownerAdmin ? 'super_admin' : matchedUser.roleId;
      const resolvedRoleLabel = ownerAdmin ? 'Super admin' : matchedUser.roleLabel;

      // Auto-activate invited user once verified via Google (and ensure owner stays Super admin)
      state.users = state.users.map((u) =>
        u.id === matchedUser.id
          ? {
              ...u,
              status: 'Actif',
              roleId: resolvedRoleId,
              roleLabel: resolvedRoleLabel,
              lastActive: "à l'instant",
              lastActiveMinutes: 0,
              sessionsMonth: u.sessionsMonth + 1,
              recentEvents: [
                {
                  title: 'Connexion vérifiée via Google OAuth',
                  detail: `${rawEmail} · Compte Google lié`,
                  time: `Aujourd'hui · ${t}`,
                },
                ...u.recentEvents,
              ],
            }
          : u
      );

      await saveUserCredential({
        email: rawEmail,
        provider: 'google',
        googleSub: profile.sub,
      });

      const sessionData = {
        email: matchedUser.email,
        name: matchedUser.name,
        initials: matchedUser.initials || makeInitials(matchedUser.name),
        role: resolvedRoleLabel,
      };

      const log = createActivityLog(sessionData, {
        verb: "s'est connecté via",
        targetName: 'Google OAuth',
        subtitle: `${rawEmail} · Identité Google vérifiée`,
        category: 'Connexions',
        changeFrom: 'Hors ligne',
        changeTo: 'Connecté',
        reason: 'Authentification OAuth 2.0 Google',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      await saveStoreState(state);

      const permissions = resolvePermissionsForRole(resolvedRoleId, state.roles, ownerAdmin);
      const canEnterBackoffice = hasAnyBackofficePermission(
        permissions,
        ownerAdmin || resolvedRoleId === 'super_admin'
      );

      const res = NextResponse.redirect(
        new URL(canEnterBackoffice ? '/' : '/espace-membre', origin)
      );
      clearStateCookie(res);
      setSessionCookie(res, sessionData, parsedState.remember);
      return res;
    }

    // Seeded Super Admin matching email
    if (rawEmail === DEFAULT_DEMO_SESSION.email.toLowerCase()) {
      await saveUserCredential({
        email: rawEmail,
        provider: 'google',
        googleSub: profile.sub,
      });
      const log = createActivityLog(DEFAULT_DEMO_SESSION, {
        verb: "s'est connecté via",
        targetName: 'Google OAuth',
        subtitle: `${rawEmail} · Identité Google vérifiée`,
        category: 'Connexions',
        changeFrom: 'Hors ligne',
        changeTo: 'Connecté',
        reason: 'Authentification OAuth 2.0 Google',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      await saveStoreState(state);

      const res = NextResponse.redirect(new URL('/', origin));
      clearStateCookie(res);
      setSessionCookie(res, DEFAULT_DEMO_SESSION, parsedState.remember);
      return res;
    }

    // Brand-new user signing up via Google (owner emails always bypass invite/domain locks and get Super admin)
    if (!ownerAdmin && state.settings.accessMode === 'invite') {
      return fail('invite_only');
    }

    if (!ownerAdmin && state.settings.restrictDomains && state.settings.allowedDomains.length > 0) {
      const allowed = state.settings.allowedDomains.some((dom) => {
        const cleanDom = dom.trim().toLowerCase();
        if (!cleanDom) return false;
        const suffix = cleanDom.startsWith('@') ? cleanDom : `@${cleanDom}`;
        return rawEmail.endsWith(suffix);
      });
      if (!allowed) {
        return fail('domain_restricted');
      }
    }

    const defaultRole = ownerAdmin
      ? { id: 'super_admin', name: 'Super admin' }
      : state.roles.find((r) => r.isDefault) ||
        state.roles.find((r) => r.id === 'user') || {
          id: 'user',
          name: 'Utilisateur',
        };

    const isPending = !ownerAdmin && state.settings.accessMode === 'manual';
    const initials = makeInitials(displayName);
    const newUser: PlatformUser = {
      id: `usr_${Date.now().toString(36)}_${Math.floor(Math.random() * 900 + 100)}`,
      name: displayName,
      initials,
      email: rawEmail,
      status: isPending ? 'En attente' : 'Actif',
      roleId: defaultRole.id,
      roleLabel: defaultRole.name,
      plan: 'Free',
      registeredAt: todayFrDate(),
      registeredIso: new Date().toISOString().slice(0, 10),
      lastActive: isPending ? 'En attente de validation' : "à l'instant",
      lastActiveMinutes: isPending ? 999999 : 0,
      country: 'France',
      device: 'Google OAuth · Web',
      sessionsMonth: isPending ? 0 : 1,
      completedCourses: 0,
      supportTickets: 0,
      recentEvents: [
        {
          title: isPending
            ? 'Inscription Google créée (en attente de validation)'
            : 'Compte créé via Google OAuth',
          detail: `${rawEmail} · Identité vérifiée par Google`,
          time: `Aujourd'hui · ${t}`,
        },
      ],
    };

    await saveUserCredential({
      email: rawEmail,
      provider: 'google',
      googleSub: profile.sub,
    });

    const log = createActivityLog(
      { name: displayName, initials, role: defaultRole.name },
      {
        verb: isPending ? 'a demandé un accès Google pour' : "s'est inscrit via Google",
        targetName: rawEmail,
        subtitle: isPending
          ? 'Validation manuelle requise par un administrateur'
          : `Rôle ${defaultRole.name} · Compte Google OAuth`,
        category: 'Comptes',
        changeFrom: 'Nouveau visiteur',
        changeTo: isPending ? 'En attente' : 'Actif',
        reason: 'Inscription OAuth 2.0 Google',
      }
    );

    state.users = [newUser, ...state.users];
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    if (isPending) {
      const res = NextResponse.redirect(new URL('/connexion?info=pending_approval', origin));
      clearStateCookie(res);
      return res;
    }

    const permissions = resolvePermissionsForRole(newUser.roleId, state.roles, ownerAdmin);
    const canEnterBackoffice = hasAnyBackofficePermission(
      permissions,
      ownerAdmin || newUser.roleId === 'super_admin'
    );

    const sessionData = {
      email: newUser.email,
      name: newUser.name,
      initials: newUser.initials,
      role: newUser.roleLabel,
    };
    const res = NextResponse.redirect(
      new URL(canEnterBackoffice ? '/' : '/espace-membre', origin)
    );
    clearStateCookie(res);
    setSessionCookie(res, sessionData, parsedState.remember);
    return res;
  } catch {
    return fail('google_failed');
  }
}
