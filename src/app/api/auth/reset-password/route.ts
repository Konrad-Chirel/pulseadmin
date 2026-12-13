import { NextResponse, type NextRequest } from 'next/server';
import { hashPassword, verifyToken, type ResetTokenPayload } from '@/lib/auth';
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
  const payload = verifyToken<ResetTokenPayload>(token);
  if (!payload || payload.kind !== 'reset') {
    return NextResponse.json({ valid: false, error: 'Lien expiré ou invalide.' }, { status: 400 });
  }
  return NextResponse.json({ valid: true, email: payload.email });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const payload = verifyToken<ResetTokenPayload>(token);
    if (!payload || payload.kind !== 'reset') {
      return NextResponse.json(
        { error: 'Ce lien de réinitialisation est expiré ou invalide.' },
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
    if (payload.userId) {
      state.users = state.users.map((u) =>
        u.id === payload.userId
          ? {
              ...u,
              recentEvents: [
                {
                  title: 'Mot de passe réinitialisé avec succès',
                  detail: 'Validation par lien sécurisé',
                  time: `Aujourd'hui · ${t}`,
                },
                ...u.recentEvents,
              ],
            }
          : u
      );
    }

    const log = createActivityLog(
      { name: payload.email, initials: payload.email.slice(0, 2).toUpperCase(), role: 'Utilisateur' },
      {
        verb: 'a réinitialisé le mot de passe de',
        targetName: payload.email,
        subtitle: 'Nouveau mot de passe enregistré',
        category: 'Sécurité',
        changeFrom: 'Lien temporaire',
        changeTo: 'Mot de passe mis à jour',
        reason: 'Réinitialisation confirmée par l’utilisateur',
      }
    );
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    return NextResponse.json({ success: true, email: payload.email });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}
