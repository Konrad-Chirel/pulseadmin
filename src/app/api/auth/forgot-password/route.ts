import { NextResponse, type NextRequest } from 'next/server';
import { generateJti, getOriginFromRequest, signToken } from '@/lib/auth';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import { checkEmailRateLimit, sendPasswordResetEmail } from '@/lib/email';
import {
  checkRateLimit,
  getClientIp,
  MAX_EMAIL_LENGTH,
  parseJsonObject,
  verifySameOrigin,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

const GENERIC_RESET_MESSAGE =
  'Si un compte actif correspond à cette adresse, un lien de réinitialisation a été envoyé par e-mail.';

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const ip = getClientIp(request);
  if (!checkRateLimit(`forgot:ip:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: 'Trop de demandes. Veuillez patienter une minute.' },
      { status: 429 }
    );
  }

  const parsed = await parseJsonObject(request);
  if (parsed.error) return parsed.error;
  const body = parsed.data;

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!rawEmail || rawEmail.length > MAX_EMAIL_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
  }

  if (!checkEmailRateLimit(`forgot:${rawEmail}`)) {
    return NextResponse.json(
      { error: 'Trop de demandes pour cette adresse. Veuillez patienter une minute.' },
      { status: 429 }
    );
  }

  try {
    const state = await getStoreState();
    const matched = state.users.find(
      (u) => u.email.toLowerCase() === rawEmail && u.status === 'Actif'
    );

    // Uniform generic 200 response to prevent account enumeration; never expose resetUrl in JSON
    if (!matched) {
      return NextResponse.json({
        success: true,
        message: GENERIC_RESET_MESSAGE,
      });
    }

    const token = signToken(
      { kind: 'reset', jti: generateJti(), email: matched.email, userId: matched.id },
      30 * 60
    );
    const origin = getOriginFromRequest(request);
    const resetUrl = `${origin}/reinitialiser?token=${encodeURIComponent(token)}`;

    const emailResult = await sendPasswordResetEmail({
      to: matched.email,
      name: matched.name,
      productName: state.settings.productName,
      resetUrl,
    });

    const log = createActivityLog(
      { name: matched.name, initials: matched.initials, role: matched.roleLabel },
      {
        verb: 'a demandé une réinitialisation de mot de passe pour',
        targetName: matched.email,
        subtitle: emailResult.delivered
          ? 'E-mail de réinitialisation envoyé via Resend · Usage unique (30 min)'
          : 'Demande traitée · Livraison e-mail non confirmée',
        category: 'Sécurité',
        changeFrom: 'Session fermée',
        changeTo: 'Lien envoyé',
        reason: 'Procédure mot de passe oublié',
      }
    );
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    return NextResponse.json({
      success: true,
      message: GENERIC_RESET_MESSAGE,
      emailResult: {
        delivered: emailResult.delivered,
        provider: emailResult.provider,
        warning: emailResult.delivered ? undefined : emailResult.warning,
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Service temporairement indisponible.' },
      { status: 503 }
    );
  }
}
