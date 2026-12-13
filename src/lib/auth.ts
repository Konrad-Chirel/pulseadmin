import crypto from 'crypto';
import type { NextRequest, NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'pulseadmin_session';
export const OAUTH_STATE_COOKIE_NAME = 'pulseadmin_oauth_state';
const MAX_PASSWORD_LEN = 128;
const DEV_FALLBACK_SECRET = 'pulseadmin-local-dev-secret-change-in-production';
const DUMMY_SCRYPT_HASH =
  'scrypt$00112233445566778899aabbccddeeff$' + '0'.repeat(128);

export interface SessionPayload {
  email: string;
  name: string;
  initials: string;
  role: string;
  sv?: number;
  exp: number;
}

export interface InviteTokenPayload {
  kind: 'invite';
  jti: string;
  userId: string;
  email: string;
  name: string;
  roleLabel: string;
  plan: string;
  exp: number;
}

export interface ResetTokenPayload {
  kind: 'reset';
  jti: string;
  email: string;
  userId?: string;
  exp: number;
}

export interface MagicLinkTokenPayload {
  kind: 'magic';
  jti: string;
  email: string;
  exp: number;
}

export interface OAuthStateTokenPayload {
  kind: 'oauth_state';
  nonce: string;
  remember: boolean;
  exp: number;
}

export function generateJti(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function hashPassword(password: string): string {
  if (typeof password !== 'string' || password.length === 0 || password.length > MAX_PASSWORD_LEN) {
    throw new Error('Invalid password length');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (typeof password !== 'string' || password.length === 0 || password.length > MAX_PASSWORD_LEN) {
    return false;
  }
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Runs an equivalent scrypt derivation to equalize response time on unknown users. */
export function runDummyPasswordCheck(password: string): void {
  const safeInput =
    typeof password === 'string' && password.length > 0
      ? password.slice(0, MAX_PASSWORD_LEN)
      : 'dummy-password-check';
  verifyPassword(safeInput, DUMMY_SCRYPT_HASH);
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

function getSecret(): string {
  const configured = (process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || '').trim();
  if (process.env.NODE_ENV === 'production') {
    if (
      !configured ||
      configured.length < 32 ||
      configured === DEV_FALLBACK_SECRET ||
      configured.startsWith('change-this')
    ) {
      throw new Error('AUTH_SECRET must be configured (>= 32 chars) in production.');
    }
    return configured;
  }
  return configured || DEV_FALLBACK_SECRET;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function hmacSign(data: string): string {
  return base64UrlEncode(crypto.createHmac('sha256', getSecret()).update(data).digest());
}

export function signToken<T extends Record<string, unknown>>(
  payload: T,
  ttlSeconds: number
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = base64UrlEncode(JSON.stringify({ ...payload, exp }));
  const sig = hmacSign(body);
  return `${body}.${sig}`;
}

export function verifyToken<T extends { exp: number }>(token: string | undefined | null): T | null {
  if (!token || typeof token !== 'string' || token.length > 4096) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = hmacSign(body);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as T;
    if (!parsed || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const OWNER_ADMIN_EMAILS = new Set(['mdgkonrad@gmail.com']);

export function isOwnerAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return OWNER_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export function getSessionFromRequest(request: NextRequest): SessionPayload | null {
  const raw = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifyToken<SessionPayload>(raw);
}

export function setSessionCookie(
  response: NextResponse,
  session: Omit<SessionPayload, 'exp'>,
  remember = true,
  sessionTimeoutHours?: number
): void {
  const hours =
    typeof sessionTimeoutHours === 'number' && Number.isFinite(sessionTimeoutHours)
      ? Math.max(1, Math.min(720, Math.round(sessionTimeoutHours)))
      : remember
        ? 24 * 7
        : 12;
  const ttl = remember ? hours * 3600 : Math.min(hours, 12) * 3600;
  const token = signToken(session, ttl);
  const isProd = process.env.NODE_ENV === 'production';

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    ...(remember ? { maxAge: ttl } : {}),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  const isProd = process.env.NODE_ENV === 'production';
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 0,
  });
}

export function getOriginFromRequest(request: NextRequest): string {
  const isProd = process.env.NODE_ENV === 'production';
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || (!isProd && parsed.protocol === 'http:')) {
        return parsed.origin;
      }
    } catch {
      // Fall through to strict validation below
    }
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const cleanHost = vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (/^[a-z0-9.-]+$/i.test(cleanHost)) {
      return `https://${cleanHost}`;
    }
  }

  if (!isProd) {
    const host = (request.headers.get('host') || 'localhost:3005').trim();
    if (/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host)) {
      return `http://${host}`;
    }
    return 'http://localhost:3005';
  }

  throw new Error('NEXT_PUBLIC_SITE_URL must be configured as an HTTPS origin in production.');
}
