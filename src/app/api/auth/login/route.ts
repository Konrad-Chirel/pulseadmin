import { NextResponse, type NextRequest } from 'next/server';
import {
  DEFAULT_DEMO_SESSION,
  getOriginFromRequest,
  setSessionCookie,
  signToken,
} from '@/lib/auth';
import { createActivityLog, getStoreState, makeInitials, saveStoreState } from '@/lib/db';
import { checkEmailRateLimit, sendMagicLinkEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const remember = body.remember !== false;
    const method = typeof body.method === 'string' ? body.method : 'password';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const state = await getStoreState();

    // Google OAuth quick sign-in
    if (method === 'google') {
      if (!state.settings.authMethods.googleOAuth) {
        return NextResponse.json(
          { error: 'La connexion Google Workspace / OAuth est désactivée dans les paramètres.' },
          { status: 403 }
        );
      }
      const email = rawEmail && emailRegex.test(rawEmail) ? rawEmail : DEFAULT_DEMO_SESSION.email;
      const sessionData = { ...DEFAULT_DEMO_SESSION, email };
      const log = createActivityLog(sessionData, {
        verb: "s'est connecté via",
        targetName: 'Google Workspace / OAuth',
        subtitle: `${email} · Session authentifiée (cookie HttpOnly)`,
        category: 'Connexions',
        changeFrom: 'Hors ligne',
        changeTo: 'Connecté',
        reason: 'Connexion au back-office PulseAdmin',
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);

      const res = NextResponse.json({
        success: true,
        admin: sessionData,
        state: nextState,
      });
      setSessionCookie(res, sessionData, remember);
      return res;
    }

    if (!rawEmail || !emailRegex.test(rawEmail)) {
      return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
    }

    // Magic Link flow: sends a REAL email containing a signed 15-minute link!
    if (method === 'magic') {
      if (!state.settings.authMethods.magicLink) {
        return NextResponse.json(
          { error: 'La connexion par lien magique est désactivée dans les paramètres.' },
          { status: 403 }
        );
      }
      if (!checkEmailRateLimit(`magic:${rawEmail}`)) {
        return NextResponse.json(
          { error: 'Trop de demandes de lien magique. Patientez une minute.' },
          { status: 429 }
        );
      }

      const token = signToken({ kind: 'magic', email: rawEmail }, 15 * 60);
      const origin = getOriginFromRequest(request);
      const magicUrl = `${origin}/api/auth/magic?token=${encodeURIComponent(token)}`;

      const emailResult = await sendMagicLinkEmail({
        to: rawEmail,
        productName: state.settings.productName,
        magicUrl,
      });

      const log = createActivityLog(DEFAULT_DEMO_SESSION, {
        verb: 'a généré un lien magique pour',
        targetName: rawEmail,
        subtitle: emailResult.delivered
          ? 'E-mail envoyé via Resend · Valable 15 min'
          : emailResult.warning || 'Lien temporaire généré · Valable 15 min',
        category: 'Connexions',
        changeFrom: 'Hors ligne',
        changeTo: 'Lien magique envoyé',
        reason: 'Demande de connexion sans mot de passe',
      });
      state.logs = [log, ...state.logs];
      await saveStoreState(state);

      return NextResponse.json({
        success: true,
        magicSent: true,
        magicUrl,
        emailResult,
      });
    }

    // Email + Password sign-in
    const minLen = state.settings.security.enforceStrongPassword ? 8 : 6;
    if (password.length < minLen) {
      return NextResponse.json(
        { error: `Le mot de passe doit contenir au moins ${minLen} caractères.` },
        { status: 400 }
      );
    }

    const matchedUser = state.users.find((u) => u.email.toLowerCase() === rawEmail);
    if (matchedUser && matchedUser.status === 'Suspendu') {
      return NextResponse.json(
        { error: 'Ce compte est suspendu. Contactez un Super administrateur.' },
        { status: 403 }
      );
    }

    const sessionData = matchedUser
      ? {
          email: matchedUser.email,
          name: matchedUser.name,
          initials: matchedUser.initials || makeInitials(matchedUser.name),
          role: matchedUser.roleLabel,
        }
      : {
          ...DEFAULT_DEMO_SESSION,
          email: rawEmail,
        };

    const log = createActivityLog(sessionData, {
      verb: "s'est connecté via",
      targetName: 'E-mail & mot de passe',
      subtitle: `${rawEmail} · Session ${remember ? 'persistante' : 'temporaire'} (cookie HttpOnly)`,
      category: 'Connexions',
      changeFrom: 'Hors ligne',
      changeTo: 'Connecté',
      reason: 'Connexion au back-office PulseAdmin',
    });
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    const nextState = await saveStoreState(state);

    const res = NextResponse.json({
      success: true,
      admin: sessionData,
      state: nextState,
    });
    setSessionCookie(res, sessionData, remember);
    return res;
  } catch {
    return NextResponse.json({ error: 'Requête de connexion invalide.' }, { status: 400 });
  }
}
