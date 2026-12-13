import { NextResponse, type NextRequest } from 'next/server';
import { hashPassword, verifyToken, type InviteTokenPayload } from '@/lib/auth';
import {
  createActivityLog,
  getStoreState,
  nowTimeString,
  saveStoreState,
  saveUserCredential,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const payload = verifyToken<InviteTokenPayload>(token);
  if (!payload || payload.kind !== 'invite') {
    return NextResponse.json(
      { valid: false, error: "Ce lien d'invitation est expiré ou invalide." },
      { status: 400 }
    );
  }
  const state = await getStoreState();
  const user = state.users.find((u) => u.id === payload.userId);
  return NextResponse.json({
    valid: true,
    alreadyActive: user?.status === 'Actif',
    productName: state.settings.productName,
    invite: {
      name: payload.name,
      email: payload.email,
      roleLabel: payload.roleLabel,
      plan: payload.plan,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const payload = verifyToken<InviteTokenPayload>(token);
    if (!payload || payload.kind !== 'invite') {
      return NextResponse.json(
        { error: "Ce lien d'invitation est expiré ou invalide." },
        { status: 400 }
      );
    }

    const state = await getStoreState();
    const minLen = state.settings.security.enforceStrongPassword ? 8 : 6;
    if (password.length < minLen) {
      return NextResponse.json(
        { error: `Le mot de passe doit contenir au moins ${minLen} caractères.` },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(password);
    await saveUserCredential({
      email: payload.email,
      passwordHash,
      provider: 'password',
    });

    const t = nowTimeString();
    state.users = state.users.map((u) =>
      u.id === payload.userId
        ? {
            ...u,
            status: 'Actif',
            lastActive: "à l'instant",
            lastActiveMinutes: 0,
            device: 'Navigateur web',
            sessionsMonth: Math.max(1, u.sessionsMonth),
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
        name: payload.name,
        initials: payload.name.slice(0, 2).toUpperCase(),
        role: payload.roleLabel,
      },
      {
        verb: 'a accepté son invitation et activé son compte',
        targetName: payload.email,
        subtitle: `Rôle ${payload.roleLabel} · Plan ${payload.plan}`,
        category: 'Comptes',
        changeFrom: 'Invité',
        changeTo: 'Actif',
        reason: 'Activation du compte depuis le lien d’invitation par e-mail',
      }
    );

    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    return NextResponse.json({ success: true, email: payload.email });
  } catch {
    return NextResponse.json({ error: "Erreur lors de l'activation du compte." }, { status: 400 });
  }
}
