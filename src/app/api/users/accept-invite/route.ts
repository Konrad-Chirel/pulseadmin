import { NextResponse, type NextRequest } from 'next/server';
import { hashPassword, verifyToken, type InviteTokenPayload } from '@/lib/auth';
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
  getClientIp,
  parseJsonObject,
  validatePasswordPolicy,
  verifySameOrigin,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const payload = verifyToken<InviteTokenPayload>(token);
  if (!payload || payload.kind !== 'invite' || !payload.jti) {
    return NextResponse.json(
      { valid: false, error: "Ce lien d'invitation est expiré ou invalide." },
      { status: 400 }
    );
  }
  try {
    const state = await getStoreState();
    const user = state.users.find((u) => u.id === payload.userId);
    if (!user) {
      return NextResponse.json(
        { valid: false, error: "Ce lien d'invitation n'est plus valide." },
        { status: 400 }
      );
    }
    return NextResponse.json({
      valid: user.status === 'Invité',
      alreadyActive: user.status === 'Actif',
      productName: state.settings.productName,
      invite: {
        name: payload.name,
        email: payload.email,
        roleLabel: payload.roleLabel,
        plan: payload.plan,
      },
    });
  } catch {
    return NextResponse.json({ valid: false, error: 'Service indisponible.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const ip = getClientIp(request);
  if (!checkRateLimit(`accept-invite:ip:${ip}`, 10, 60_000)) {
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

  const payload = verifyToken<InviteTokenPayload>(token);
  if (!payload || payload.kind !== 'invite' || !payload.jti) {
    return NextResponse.json(
      { error: "Ce lien d'invitation est expiré ou invalide." },
      { status: 400 }
    );
  }

  try {
    const state = await getStoreState();
    const targetUser = state.users.find(
      (u) =>
        u.id === payload.userId &&
        u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );

    // Strictly require that the account is still in 'Invité' state — prevents replay / reactivation of suspended accounts
    if (!targetUser || targetUser.status !== 'Invité') {
      return NextResponse.json(
        { error: "Cette invitation a déjà été utilisée ou n'est plus active." },
        { status: 409 }
      );
    }

    const policyError = validatePasswordPolicy(
      password,
      state.settings.security.enforceStrongPassword
    );
    if (policyError) {
      return NextResponse.json({ error: policyError }, { status: 400 });
    }

    const consumed = await consumeOneTimeToken(payload.jti, payload.exp);
    if (!consumed) {
      return NextResponse.json(
        { error: "Ce lien d'invitation a déjà été utilisé." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const savedCred = await saveUserCredential({
      email: targetUser.email,
      passwordHash,
      provider: 'password',
    });
    if (!savedCred) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer le mot de passe. Réessayez." },
        { status: 503 }
      );
    }

    const t = nowTimeString();
    state.users = state.users.map((u) =>
      u.id === targetUser.id
        ? {
            ...u,
            status: 'Actif',
            lastActive: "à l'instant",
            lastActiveMinutes: 0,
            device: 'Navigateur web',
            sessionsMonth: Math.max(1, u.sessionsMonth),
            sessionVersion: (u.sessionVersion ?? 0) + 1,
            recentEvents: [
              {
                title: 'Invitation acceptée et compte activé',
                detail: 'Mot de passe configuré par l’utilisateur',
                time: `Aujourd'hui · ${t}`,
              },
              ...u.recentEvents,
            ],
          }
        : u
    );

    const log = createActivityLog(
      {
        name: targetUser.name,
        initials: targetUser.initials,
        role: targetUser.roleLabel,
      },
      {
        verb: 'a accepté son invitation et activé son compte',
        targetName: targetUser.email,
        subtitle: `Rôle ${targetUser.roleLabel} · Plan ${targetUser.plan}`,
        category: 'Comptes',
        changeFrom: 'Invité',
        changeTo: 'Actif',
        reason: 'Activation du compte depuis le lien d’invitation à usage unique',
      }
    );

    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    return NextResponse.json({ success: true, email: targetUser.email });
  } catch {
    return NextResponse.json(
      { error: "Service temporairement indisponible lors de l'activation." },
      { status: 503 }
    );
  }
}
