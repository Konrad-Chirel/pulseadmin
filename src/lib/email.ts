import { Resend } from 'resend';

export interface EmailDeliveryResult {
  delivered: boolean;
  simulated?: boolean;
  provider: 'resend' | 'none';
  messageId?: string;
  warning?: string;
}

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
const RATE_MAP_CAP = 2000;

export function checkEmailRateLimit(key: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size > RATE_MAP_CAP) {
    for (const [k, v] of rateLimitMap.entries()) {
      if (v.resetAt < now) rateLimitMap.delete(k);
    }
    while (rateLimitMap.size > RATE_MAP_CAP) {
      const oldest = rateLimitMap.keys().next().value;
      if (!oldest) break;
      rateLimitMap.delete(oldest);
    }
  }
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) return false;
  entry.count += 1;
  return true;
}

function sanitizeSafeUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') return parsed.toString();
    if (
      parsed.protocol === 'http:' &&
      process.env.NODE_ENV !== 'production' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeader(val: string, maxLen = 140): string {
  return val.replace(/[\r\n]/g, ' ').trim().slice(0, maxLen);
}

function buildPulseEmailHtml(params: {
  productName: string;
  badge: string;
  heading: string;
  intro: string;
  bodyText?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  metaRows?: { label: string; value: string }[];
  footerNote: string;
}): string {
  const product = escapeHtml(params.productName);
  const badge = escapeHtml(params.badge);
  const heading = escapeHtml(params.heading);
  const intro = escapeHtml(params.intro);
  const footerNote = escapeHtml(params.footerNote);
  const safeCtaUrl = sanitizeSafeUrl(params.ctaUrl);
  const bodyBlock = params.bodyText
    ? `<div style="background-color:#FAFAF7;border:1px solid #E7E5DE;border-radius:10px;padding:16px;font-size:14px;line-height:1.65;color:#14161C;">${escapeHtml(params.bodyText).replace(/\n/g, '<br/>')}</div>`
    : '';

  const metaHtml =
    params.metaRows && params.metaRows.length > 0
      ? `<table role="presentation" style="width:100%;border-collapse:collapse;background-color:#FAFAF7;border:1px solid #E7E5DE;border-radius:10px;margin:20px 0;">
          ${params.metaRows
            .map(
              (r, i) => `
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#555B66;font-weight:600;${
                i > 0 ? 'border-top:1px solid #E7E5DE;' : ''
              }">${escapeHtml(r.label)}</td>
              <td style="padding:10px 14px;font-size:13px;color:#14161C;font-weight:600;text-align:right;${
                i > 0 ? 'border-top:1px solid #E7E5DE;' : ''
              }">${escapeHtml(r.value)}</td>
            </tr>`
            )
            .join('')}
        </table>`
      : '';

  const ctaHtml =
    params.ctaLabel && safeCtaUrl
      ? `<div style="margin:24px 0 8px 0;">
          <a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block;background-color:#2547D0;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:10px;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </div>
        <p style="margin:12px 0 0 0;font-size:11px;color:#8A8F98;word-break:break-all;">
          Lien direct : <a href="${escapeHtml(safeCtaUrl)}" style="color:#2547D0;">${escapeHtml(safeCtaUrl)}</a>
        </p>`
      : '';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:32px 14px;background-color:#F6F5F1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14161C;-webkit-font-smoothing:antialiased;">
  <table role="presentation" style="width:100%;max-width:560px;margin:0 auto;border-collapse:collapse;">
    <tr>
      <td>
        <div style="background-color:#FFFFFF;border:1px solid #E7E5DE;border-radius:14px;padding:30px 28px;box-shadow:0 4px 16px rgba(20,22,28,0.04);">
          <table role="presentation" style="width:100%;border-collapse:collapse;margin-bottom:22px;">
            <tr>
              <td style="vertical-align:middle;">
                <span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;background-color:#2547D0;color:#FFFFFF;border-radius:7px;font-weight:800;font-size:12px;vertical-align:middle;">PA</span>
                <span style="font-size:15px;font-weight:700;color:#14161C;margin-left:8px;vertical-align:middle;">PulseAdmin · ${product}</span>
              </td>
              <td style="text-align:right;vertical-align:middle;">
                <span style="display:inline-block;background-color:#EAEFFC;color:#1E3A8A;font-size:11px;font-weight:700;padding:4px 10px;border-radius:6px;">${badge}</span>
              </td>
            </tr>
          </table>

          <h1 style="margin:0 0 10px 0;font-size:21px;line-height:1.3;font-weight:700;color:#14161C;">${heading}</h1>
          <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#555B66;">${intro}</p>

          ${bodyBlock}
          ${metaHtml}
          ${ctaHtml}

          <div style="margin-top:26px;padding-top:16px;border-top:1px solid #E7E5DE;font-size:11px;line-height:1.5;color:#8A8F98;">
            ${footerNote}
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function deliverEmail(params: {
  to: string;
  subject: string;
  html: string;
  productName: string;
}): Promise<EmailDeliveryResult> {
  const client = getResendClient();
  if (!client) {
    return {
      delivered: false,
      simulated: true,
      provider: 'none',
      warning: 'RESEND_API_KEY non configurée : e-mail simulé localement.',
    };
  }

  const fromName = sanitizeHeader(params.productName, 40) || 'PulseAdmin';
  const fromAddress =
    process.env.RESEND_FROM_EMAIL?.trim() || `${fromName} <onboarding@resend.dev>`;

  try {
    const { data, error } = await client.emails.send({
      from: fromAddress,
      to: [params.to.trim()],
      subject: sanitizeHeader(params.subject, 160),
      html: params.html,
    });

    if (error) {
      const rawMsg = error.message || '';
      if (rawMsg.includes('only send testing emails to your own email address')) {
        return {
          delivered: false,
          provider: 'resend',
          warning:
            "Mode test Resend : l'envoi réel est limité à l'adresse de votre compte Resend tant qu'un domaine n'est pas vérifié sur resend.com/domains.",
        };
      }
      return {
        delivered: false,
        provider: 'resend',
        warning: rawMsg || "Échec de l'envoi via Resend.",
      };
    }

    return {
      delivered: true,
      provider: 'resend',
      messageId: data?.id,
    };
  } catch (err) {
    return {
      delivered: false,
      provider: 'resend',
      warning: err instanceof Error ? err.message : "Erreur réseau lors de l'envoi.",
    };
  }
}

export async function sendInviteEmail(params: {
  to: string;
  name: string;
  roleName: string;
  plan: string;
  productName: string;
  inviterName: string;
  acceptUrl: string;
}): Promise<EmailDeliveryResult> {
  const html = buildPulseEmailHtml({
    productName: params.productName,
    badge: 'Invitation',
    heading: `Bienvenue sur ${params.productName}, ${params.name} !`,
    intro: `${params.inviterName} vous a invité à rejoindre l'espace ${params.productName}. Cliquez sur le bouton ci-dessous pour activer votre compte et choisir votre mot de passe.`,
    metaRows: [
      { label: 'Adresse e-mail', value: params.to },
      { label: 'Rôle attribué', value: params.roleName },
      { label: 'Forfait', value: params.plan },
    ],
    ctaLabel: 'Activer mon compte',
    ctaUrl: params.acceptUrl,
    footerNote: `Cette invitation est valable 7 jours. Si vous n'attendiez pas cet e-mail, vous pouvez l'ignorer en toute sécurité.`,
  });

  return deliverEmail({
    to: params.to,
    subject: `Invitation à rejoindre ${params.productName}`,
    html,
    productName: params.productName,
  });
}

export async function sendDirectUserEmail(params: {
  to: string;
  name: string;
  subject: string;
  message: string;
  productName: string;
  senderName: string;
}): Promise<EmailDeliveryResult> {
  const html = buildPulseEmailHtml({
    productName: params.productName,
    badge: 'Message admin',
    heading: params.subject,
    intro: `Bonjour ${params.name}, vous avez reçu un message de ${params.senderName} (${params.productName}) :`,
    bodyText: params.message,
    footerNote: `Envoyé depuis le back-office PulseAdmin pour ${params.productName}.`,
  });

  return deliverEmail({
    to: params.to,
    subject: params.subject,
    html,
    productName: params.productName,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  productName: string;
  resetUrl: string;
}): Promise<EmailDeliveryResult> {
  const html = buildPulseEmailHtml({
    productName: params.productName,
    badge: 'Sécurité',
    heading: 'Réinitialisation de votre mot de passe',
    intro: `Bonjour ${params.name}, une demande de réinitialisation de mot de passe a été déclenchée pour votre compte ${params.productName}.`,
    ctaLabel: 'Choisir un nouveau mot de passe',
    ctaUrl: params.resetUrl,
    footerNote: `Ce lien sécurisé expire dans 30 minutes. Si vous n'êtes pas à l'origine de cette demande, contactez immédiatement un administrateur.`,
  });

  return deliverEmail({
    to: params.to,
    subject: `Réinitialisation de mot de passe — ${params.productName}`,
    html,
    productName: params.productName,
  });
}

export async function sendMagicLinkEmail(params: {
  to: string;
  productName: string;
  magicUrl: string;
}): Promise<EmailDeliveryResult> {
  const html = buildPulseEmailHtml({
    productName: params.productName,
    badge: 'Lien magique',
    heading: `Votre lien de connexion à ${params.productName}`,
    intro: `Cliquez sur le bouton ci-dessous pour vous connecter instantanément au back-office PulseAdmin sans mot de passe.`,
    ctaLabel: 'Me connecter maintenant',
    ctaUrl: params.magicUrl,
    footerNote: `Ce lien à usage temporaire expire dans 15 minutes.`,
  });

  return deliverEmail({
    to: params.to,
    subject: `Lien de connexion — ${params.productName}`,
    html,
    productName: params.productName,
  });
}
