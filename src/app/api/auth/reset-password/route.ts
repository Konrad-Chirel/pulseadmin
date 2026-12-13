import { NextResponse, type NextRequest } from 'next/server';
import { hashPassword, verifyToken, type ResetTokenPayload } from '@/lib/auth';
import {
  consumeOneTimeToken,
  createActivityLog,
  getStoreState,
  nowTimeString,
  saveStoreState,
  saveUserCredential,
} from '@/lib/db';
import {
  checkRateLimit,
  clearFailedLogins,
  getClientIp,
  parseJsonObject,
  validatePasswordPolicy,
  verifySameOrigin,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const payload = verifyToken<ResetTokenPayload>(token);
  if (!payload || payload.kind !== 'reset' || !payload.jti) {
    return NextResponse.json({ valid: false, error: 'Lien expiré ou invalide.' }, { status: 400 });
  }
  return NextResponse.json({ valid: true, email: payload.email });
}

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const ip = getClientIp(request);
  if (!checkRateLimit(`reset:ip:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Veuillez patienter une minute.' },
      { status: 429 }
    );
  }

  const parsed = await parseJsonObject(request);
  if (parsed.error) return parsed.error;
  const body = parsed.data;

  const token = typeof body.token === 'string' ? body.token : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const payload = verifyToken<ResetTokenPayload>(token);
  if (!payload || payload.kind !== 'reset' || !payload.jti) {
    return NextResponse.json(
      { error: 'Ce lien de réinitialisation est expiré ou invalide.' },
      { status: 400 }
    );
  }

  try {
    const state = await getStoreState();
    const policyError = validatePasswordPolicy(
      password,
      state.settings.security.enforceStrongPassword
    );
    if (policyError) {
      return NextResponse.json({ error: policyError }, { status: 400 });
    }

    const targetEmail = payload.email.trim().toLowerCase();
    const matchedUser = state.users.find(
      (u) =>
        (payload.userId && u.id === payload.userId) || u.email.toLowerCase() === targetEmail
    );
    if (!matchedUser || matchedUser.status !== 'Actif') {
      return NextResponse.json(
        { error: 'Ce lien de réinitialisation ne correspond plus à un compte actif.' },
        { status: 400 }
      );
    }

    // Enforce single-use token atomically before updating credentials
    const consumed = await consumeOneTimeToken(payload.jti, payload.exp);
    if (!consumed) {
      return NextResponse.json(
        { error: 'Ce lien de réinitialisation a déjà été utilisé.' },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(password);
    const savedCred = await saveUserCredential({
      email: matchedUser.email,
      passwordHash,
      provider: 'password',
    });
    if (!savedCred) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer le nouveau mot de passe. Réessayez." },
        { status: 503 }
      );
    }

    clearFailedLogins(matchedUser.email);

    const t = nowTimeString();
    state.users = state.users.map((u) =>
      u.id === matchedUser.id
        ? {
            ...u,
            // Increment sessionVersion so all existing cookies for this user are revoked immediately
            sessionVersion: (u.sessionVersion ?? 0) + 1,
            recentEvents: [
              {
                title: 'Mot de passe réinitialisé avec succès',
                detail: 'Anciennes sessions révoquées automatiquement',
                time: `Aujourd'hui · ${t}`,
              },
              ...u.recentEvents,
            ],
          }
        : u
    );

    const log = createActivityLog(
      { name: matchedUser.name, initials: matchedUser.initials, role: matchedUser.roleLabel },
      {
        verb: 'a réinitialisé le mot de passe de',
        targetName: matchedUser.email,
        subtitle: 'Nouveau mot de passe haché · Anciennes sessions révoquées',
        category: 'Sécurité',
        changeFrom: 'Lien à usage unique',
        changeTo: 'Mot de passe mis à jour',
        reason: 'Réinitialisation confirmée par l’utilisateur',
      }
    );
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    return NextResponse.json({ success: true, email: matchedUser.email });
  } catch {
    return NextResponse.json(
      { error: 'Service temporairement indisponible.' },
      { status: 503 }
    );
  }
}
