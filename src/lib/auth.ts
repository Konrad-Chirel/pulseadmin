import crypto from 'crypto';
import type { NextRequest, NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'pulseadmin_session';
export const LOGGED_OUT_COOKIE_NAME = 'pulseadmin_logged_out';
export const OAUTH_STATE_COOKIE_NAME = 'pulseadmin_oauth_state';
export const DEFAULT_DEMO_ADMIN_PASSWORD =
  process.env.DEMO_ADMIN_PASSWORD?.trim() || 'PulseAdmin2026!';

export interface SessionPayload {
  email: string;
  name: string;
  initials: string;
  role: string;
  exp: number;
}

export interface InviteTokenPayload {
  kind: 'invite';
  userId: string;
  email: string;
  name: string;
  roleLabel: string;
  plan: string;
  exp: number;
}

export interface ResetTokenPayload {
  kind: 'reset';
  email: string;
  userId?: string;
  exp: number;
}

export interface MagicLinkTokenPayload {
  kind: 'magic';
  email: string;
  exp: number;
}

export interface OAuthStateTokenPayload {
  kind: 'oauth_state';
  nonce: string;
  remember: boolean;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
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

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'pulseadmin-local-dev-secret-change-in-production'
  );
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
  if (!token || typeof token !== 'string') return null;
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

export const SHAREABLE_DEMO_ADMIN = {
  email: 'demo.admin@novalearn.fr',
  name: 'Alex Mercier',
  initials: 'AM',
  roleId: 'admin',
  role: 'Admin',
  defaultPassword: process.env.DEMO_ADMIN_PASSWORD?.trim() || 'DemoAdmin2026!',
} as const;

export function isOwnerAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return OWNER_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export function isShareableDemoAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === SHAREABLE_DEMO_ADMIN.email;
}

export const DEFAULT_DEMO_SESSION: Omit<SessionPayload, 'exp'> = {
  email: 'mdgkonrad@gmail.com',
  name: 'Konrad Mdg',
  initials: 'KM',
  role: 'Super admin',
};

export function getSessionFromRequest(request: NextRequest): SessionPayload | null {
  const raw = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifyToken<SessionPayload>(raw);
}

export function setSessionCookie(
  response: NextResponse,
  session: Omit<SessionPayload, 'exp'>,
  remember = true
): void {
  const ttl = remember ? 60 * 60 * 24 * 7 : 60 * 60 * 12;
  const token = signToken(session, ttl);
  const isProd = process.env.NODE_ENV === 'production';

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    ...(remember ? { maxAge: ttl } : {}),
  });
  response.cookies.set(LOGGED_OUT_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 0,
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
  response.cookies.set(LOGGED_OUT_COOKIE_NAME, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function getOriginFromRequest(request: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'localhost:3005';
  const proto =
    request.headers.get('x-forwarded-proto') ||
    (host.startsWith('localhost') || host.startsWith('127.') || host.startsWith('192.168.')
      ? 'http'
      : 'https');
  return `${proto}://${host}`;
}
