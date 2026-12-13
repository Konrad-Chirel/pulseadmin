import { NextResponse, type NextRequest } from 'next/server';
import { getOriginFromRequest } from '@/lib/auth';
import type { PermissionKey, PlatformSettings, UserStatus } from '@/types/pulseadmin';

export const MAX_PASSWORD_LENGTH = 128;
export const MAX_EMAIL_LENGTH = 254;
export const ALLOWED_USER_STATUSES: ReadonlySet<UserStatus> = new Set([
  'Actif',
  'Suspendu',
  'En attente',
  'Invité',
]);
export const ALLOWED_PERMISSION_KEYS: ReadonlySet<PermissionKey> = new Set([
  'view_users',
  'toggle_user_status',
  'change_roles',
  'view_audit_logs',
  'export_csv',
  'edit_settings',
]);
export const ALLOWED_ACCESS_MODES = new Set(['open', 'manual', 'invite'] as const);

interface RateBucket {
  count: number;
  resetAt: number;
}

const RATE_BUCKETS = new Map<string, RateBucket>();
const FAILED_LOGIN_MAP = new Map<string, { failures: number; lockedUntil: number; updatedAt: number }>();
const MAX_MAP_SIZE = 2000;

function pruneMapIfNeeded<T extends { resetAt?: number; updatedAt?: number }>(map: Map<string, T>) {
  if (map.size <= MAX_MAP_SIZE) return;
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if ((v.resetAt && v.resetAt < now) || (v.updatedAt && now - v.updatedAt > 30 * 60_000)) {
      map.delete(k);
    }
  }
  while (map.size > MAX_MAP_SIZE) {
    const firstKey = map.keys().next().value;
    if (!firstKey) break;
    map.delete(firstKey);
  }
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  pruneMapIfNeeded(RATE_BUCKETS);
  const now = Date.now();
  const bucket = RATE_BUCKETS.get(key);
  if (!bucket || now > bucket.resetAt) {
    RATE_BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

export function isLoginLockedOut(email: string): { locked: boolean; retryAfterSec: number } {
  const key = email.trim().toLowerCase();
  const rec = FAILED_LOGIN_MAP.get(key);
  if (!rec) return { locked: false, retryAfterSec: 0 };
  const now = Date.now();
  if (rec.lockedUntil > now) {
    return { locked: true, retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000) };
  }
  return { locked: false, retryAfterSec: 0 };
}

export function recordFailedLogin(email: string, maxAttempts: number): {
  failures: number;
  lockedNow: boolean;
} {
  pruneMapIfNeeded(FAILED_LOGIN_MAP);
  const key = email.trim().toLowerCase();
  const now = Date.now();
  const cap = Math.max(3, Math.min(20, maxAttempts || 5));
  const prev = FAILED_LOGIN_MAP.get(key);
  const withinWindow = prev && now - prev.updatedAt < 15 * 60_000;
  const failures = withinWindow ? prev.failures + 1 : 1;
  const lockedNow = failures >= cap;
  FAILED_LOGIN_MAP.set(key, {
    failures,
    lockedUntil: lockedNow ? now + 15 * 60_000 : 0,
    updatedAt: now,
  });
  return { failures, lockedNow };
}

export function clearFailedLogins(email: string): void {
  FAILED_LOGIN_MAP.delete(email.trim().toLowerCase());
}

/**
 * Defense-in-depth CSRF protection for mutating endpoints (POST/PATCH/DELETE).
 * Rejects cross-site requests based on Sec-Fetch-Site and Origin/Referer headers.
 */
export function verifySameOrigin(request: NextRequest): NextResponse | null {
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase();
  if (fetchSite === 'cross-site') {
    return NextResponse.json(
      { error: 'Requête cross-site bloquée par la politique de sécurité.' },
      { status: 403 }
    );
  }

  const originHeader = request.headers.get('origin')?.trim();
  const refererHeader = request.headers.get('referer')?.trim();
  const trustedOrigin = getOriginFromRequest(request);

  if (originHeader) {
    try {
      if (new URL(originHeader).origin !== new URL(trustedOrigin).origin) {
        return NextResponse.json(
          { error: 'Origine de requête non autorisée.' },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json({ error: 'En-tête Origin invalide.' }, { status: 403 });
    }
  } else if (refererHeader) {
    try {
      if (new URL(refererHeader).origin !== new URL(trustedOrigin).origin) {
        return NextResponse.json(
          { error: 'Origine de requête non autorisée.' },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json({ error: 'En-tête Referer invalide.' }, { status: 403 });
    }
  }

  return null;
}

export async function parseJsonObject(
  request: NextRequest
): Promise<{ data: Record<string, unknown>; error?: never } | { data?: never; error: NextResponse }> {
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return {
        error: NextResponse.json({ error: 'Corps JSON invalide (objet attendu).' }, { status: 400 }),
      };
    }
    return { data: raw as Record<string, unknown> };
  } catch {
    return {
      error: NextResponse.json({ error: 'Corps JSON mal formé.' }, { status: 400 }),
    };
  }
}

export function validatePasswordPolicy(
  password: string,
  enforceStrong: boolean
): string | null {
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Le mot de passe ne doit pas dépasser ${MAX_PASSWORD_LENGTH} caractères.`;
  }
  const minLen = enforceStrong ? 8 : 6;
  if (password.length < minLen) {
    return `Le mot de passe doit contenir au moins ${minLen} caractères.`;
  }
  if (enforceStrong && (!/[A-Za-zÀ-ÿ]/.test(password) || !/[\d\W_]/.test(password))) {
    return 'Mot de passe trop faible : incluez au moins une lettre et un chiffre ou symbole.';
  }
  return null;
}

export function isEmailAllowedForDomains(email: string, allowedDomains: string[]): boolean {
  const cleanEmail = email.trim().toLowerCase();
  return allowedDomains.some((dom) => {
    const cleanDom = dom.trim().toLowerCase();
    if (!cleanDom) return false;
    const suffix = cleanDom.startsWith('@') ? cleanDom : `@${cleanDom}`;
    return cleanEmail.endsWith(suffix);
  });
}

export function sanitizeSettingsPatch(
  rawPatch: Record<string, unknown>
): { patch: Partial<PlatformSettings>; error?: string } {
  const patch: Partial<PlatformSettings> = {};

  if (typeof rawPatch.productName === 'string') {
    const v = rawPatch.productName.trim().slice(0, 80);
    if (v.length < 2) return { patch, error: 'Nom de plateforme invalide.' };
    patch.productName = v;
  }

  if (typeof rawPatch.customDomain === 'string') {
    const v = rawPatch.customDomain.trim().toLowerCase().slice(0, 120);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(v)) {
      return { patch, error: 'Domaine personnalisé invalide.' };
    }
    patch.customDomain = v;
  }

  if (typeof rawPatch.supportEmail === 'string') {
    const v = rawPatch.supportEmail.trim().toLowerCase().slice(0, MAX_EMAIL_LENGTH);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      return { patch, error: 'E-mail de support invalide.' };
    }
    patch.supportEmail = v;
  }

  if (typeof rawPatch.localeTimezone === 'string') {
    patch.localeTimezone = rawPatch.localeTimezone.trim().slice(0, 80);
  }

  if (rawPatch.logoDataUrl === null || rawPatch.logoDataUrl === '') {
    patch.logoDataUrl = undefined;
  } else if (typeof rawPatch.logoDataUrl === 'string') {
    if (
      rawPatch.logoDataUrl.length > 450_000 ||
      !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(rawPatch.logoDataUrl)
    ) {
      return {
        patch,
        error: 'Format de logo invalide (PNG, JPEG ou WebP de 300 Ko max).',
      };
    }
    patch.logoDataUrl = rawPatch.logoDataUrl;
  }

  if (typeof rawPatch.accessMode === 'string') {
    if (!ALLOWED_ACCESS_MODES.has(rawPatch.accessMode as 'open' | 'manual' | 'invite')) {
      return { patch, error: "Mode d'inscription invalide." };
    }
    patch.accessMode = rawPatch.accessMode as PlatformSettings['accessMode'];
  }

  if (Array.isArray(rawPatch.allowedDomains)) {
    const cleaned: string[] = [];
    for (const item of rawPatch.allowedDomains.slice(0, 50)) {
      if (typeof item !== 'string') continue;
      const dom = item.trim().toLowerCase();
      if (!dom || dom.length > 80) continue;
      const normalized = dom.startsWith('@') ? dom : `@${dom}`;
      if (/^@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized) && !cleaned.includes(normalized)) {
        cleaned.push(normalized);
      }
    }
    patch.allowedDomains = cleaned;
  }

  if (typeof rawPatch.restrictDomains === 'boolean') {
    patch.restrictDomains = rawPatch.restrictDomains;
  }

  if (typeof rawPatch.maintenanceMode === 'boolean') {
    patch.maintenanceMode = rawPatch.maintenanceMode;
  }

  if (typeof rawPatch.maintenanceWindow === 'string') {
    patch.maintenanceWindow = rawPatch.maintenanceWindow.trim().slice(0, 60);
  }

  if (rawPatch.authMethods && typeof rawPatch.authMethods === 'object' && !Array.isArray(rawPatch.authMethods)) {
    const am = rawPatch.authMethods as Record<string, unknown>;
    const cleanAm: Partial<PlatformSettings['authMethods']> = {};
    if (typeof am.emailPassword === 'boolean') cleanAm.emailPassword = am.emailPassword;
    if (typeof am.googleOAuth === 'boolean') cleanAm.googleOAuth = am.googleOAuth;
    if (typeof am.magicLink === 'boolean') cleanAm.magicLink = am.magicLink;
    if (typeof am.admin2FA === 'boolean') cleanAm.admin2FA = am.admin2FA;
    if (Object.keys(cleanAm).length > 0) {
      patch.authMethods = cleanAm as PlatformSettings['authMethods'];
    }
  }

  if (typeof rawPatch.logoInitials === 'string') {
    const v = rawPatch.logoInitials.trim().toUpperCase().slice(0, 4);
    if (v.length >= 1) patch.logoInitials = v;
  }

  if (rawPatch.security && typeof rawPatch.security === 'object' && !Array.isArray(rawPatch.security)) {
    const sec = rawPatch.security as Record<string, unknown>;
    const cleanSec: Partial<PlatformSettings['security']> = {};
    if (typeof sec.enforceStrongPassword === 'boolean') {
      cleanSec.enforceStrongPassword = sec.enforceStrongPassword;
    }
    if (typeof sec.notifyNewAdminLogin === 'boolean') {
      cleanSec.notifyNewAdminLogin = sec.notifyNewAdminLogin;
    }
    if (typeof sec.sessionTimeoutHours === 'number' && Number.isFinite(sec.sessionTimeoutHours)) {
      cleanSec.sessionTimeoutHours = Math.max(1, Math.min(720, Math.round(sec.sessionTimeoutHours)));
    }
    if (typeof sec.maxLoginAttempts === 'number' && Number.isFinite(sec.maxLoginAttempts)) {
      cleanSec.maxLoginAttempts = Math.max(3, Math.min(20, Math.round(sec.maxLoginAttempts)));
    }
    if (Object.keys(cleanSec).length > 0) {
      patch.security = cleanSec as PlatformSettings['security'];
    }
  }

  if (rawPatch.notifications && typeof rawPatch.notifications === 'object' && !Array.isArray(rawPatch.notifications)) {
    const notif = rawPatch.notifications as Record<string, unknown>;
    const cleanNotif: Partial<PlatformSettings['notifications']> = {};
    if (typeof notif.emailSecurityAlerts === 'boolean') {
      cleanNotif.emailSecurityAlerts = notif.emailSecurityAlerts;
    }
    if (typeof notif.emailNewSignupsDigest === 'boolean') {
      cleanNotif.emailNewSignupsDigest = notif.emailNewSignupsDigest;
    }
    if (typeof notif.emailWeeklyReport === 'boolean') {
      cleanNotif.emailWeeklyReport = notif.emailWeeklyReport;
    }
    if (typeof notif.inAppRoleChanges === 'boolean') {
      cleanNotif.inAppRoleChanges = notif.inAppRoleChanges;
    }
    if (Object.keys(cleanNotif).length > 0) {
      patch.notifications = cleanNotif as PlatformSettings['notifications'];
    }
  }

  return { patch };
}
