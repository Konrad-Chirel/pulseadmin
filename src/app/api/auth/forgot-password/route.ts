import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_DEMO_SESSION, getOriginFromRequest, signToken } from '@/lib/auth';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import { checkEmailRateLimit, sendPasswordResetEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
    }

    if (!checkEmailRateLimit(`forgot:${rawEmail}`)) {
      return NextResponse.json(
        { error: 'Trop de demandes. Veuillez patienter une minute.' },
        { status: 429 }
      );
    }

    const state = await getStoreState();
    const matched = state.users.find((u) => u.email.toLowerCase() === rawEmail);
    const token = signToken(
      { kind: 'reset', email: rawEmail, userId: matched?.id },
      30 * 60
    );
    const origin = getOriginFromRequest(request);
    const resetUrl = `${origin}/reinitialiser?token=${encodeURIComponent(token)}`;

    const emailResult = await sendPasswordResetEmail({
      to: rawEmail,
      name: matched?.name || DEFAULT_DEMO_SESSION.name,
      productName: state.settings.productName,
      resetUrl,
    });

    const log = createActivityLog(DEFAULT_DEMO_SESSION, {
      verb: 'a demandé une réinitialisation de mot de passe pour',
      targetName: rawEmail,
      subtitle: emailResult.delivered
        ? 'E-mail de réinitialisation envoyé via Resend · Valable 30 min'
        : emailResult.warning || 'Lien sécurisé généré · Valable 30 min',
      category: 'Sécurité',
      changeFrom: 'Session fermée',
      changeTo: 'Lien envoyé',
      reason: 'Procédure mot de passe oublié',
    });
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    return NextResponse.json({
      success: true,
      emailResult,
      resetUrl,
    });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}
