import fs from 'fs';
import path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  INITIAL_ALERTS,
  INITIAL_LOGS,
  INITIAL_ROLES,
  INITIAL_SETTINGS,
  INITIAL_USERS,
} from '@/data/seedData';
import type {
  ActivityLog,
  LogCategory,
  PlatformSettings,
  PlatformUser,
  RoleItem,
  SecurityAlert,
} from '@/types/pulseadmin';

export interface PulseAdminStoreState {
  users: PlatformUser[];
  roles: RoleItem[];
  logs: ActivityLog[];
  alerts: SecurityAlert[];
  settings: PlatformSettings;
  notifAllRead: boolean;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'pulseadmin-db.json');
const CREDENTIALS_FILE = path.join(DATA_DIR, 'pulseadmin-credentials.json');
const WORKSPACE_ROW_ID = 'nova-learn-prod';

export interface UserCredentialRecord {
  email: string;
  passwordHash: string | null;
  provider: 'password' | 'google' | 'both' | string;
  googleSub?: string | null;
  updatedAt?: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __pulseadminState: PulseAdminStoreState | undefined;
  // eslint-disable-next-line no-var
  var __pulseadminCredentials: Record<string, UserCredentialRecord> | undefined;
  // eslint-disable-next-line no-var
  var __pulseadminUsedTokens: Map<string, number> | undefined;
}

const MAX_LOGS = 500;
const MAX_USER_EVENTS = 30;

export function createSeedState(): PulseAdminStoreState {
  return {
    users: structuredClone(INITIAL_USERS),
    roles: structuredClone(INITIAL_ROLES),
    logs: structuredClone(INITIAL_LOGS),
    alerts: structuredClone(INITIAL_ALERTS),
    settings: structuredClone(INITIAL_SETTINGS),
    notifAllRead: false,
  };
}

interface SupabaseServerConfig {
  client: SupabaseClient;
  mode: 'service_role' | 'rpc';
  dbSecret?: string;
}

function getSupabaseServerConfig(): SupabaseServerConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!url) return null;

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceRoleKey) {
    return {
      client: createClient(url, serviceRoleKey, { auth: { persistSession: false } }),
      mode: 'service_role',
    };
  }

  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const dbSecret = process.env.PULSE_DB_SECRET?.trim();
  if (publishableKey && dbSecret) {
    return {
      client: createClient(url, publishableKey, { auth: { persistSession: false } }),
      mode: 'rpc',
      dbSecret,
    };
  }

  return null;
}

export function getStorageBackendLabel(): 'supabase' | 'file' | 'memory' {
  if (getSupabaseServerConfig()) return 'supabase';
  return process.env.VERCEL ? 'memory' : 'file';
}

function normalizeState(raw: Partial<PulseAdminStoreState> | null | undefined): PulseAdminStoreState {
  const seed = createSeedState();
  if (!raw || typeof raw !== 'object') return seed;
  const users = (Array.isArray(raw.users) && raw.users.length > 0 ? raw.users : seed.users).map(
    (u) => ({
      ...u,
      recentEvents: Array.isArray(u.recentEvents) ? u.recentEvents.slice(0, MAX_USER_EVENTS) : [],
    })
  );
  const logs = (Array.isArray(raw.logs) && raw.logs.length > 0 ? raw.logs : seed.logs).slice(
    0,
    MAX_LOGS
  );
  return {
    users,
    roles: Array.isArray(raw.roles) && raw.roles.length > 0 ? raw.roles : seed.roles,
    logs,
    alerts: Array.isArray(raw.alerts) ? raw.alerts : seed.alerts,
    settings: {
      ...seed.settings,
      ...(raw.settings || {}),
      authMethods: {
        ...seed.settings.authMethods,
        ...(raw.settings?.authMethods || {}),
      },
      security: {
        ...seed.settings.security,
        ...(raw.settings?.security || {}),
      },
      notifications: {
        ...seed.settings.notifications,
        ...(raw.settings?.notifications || {}),
      },
    },
    notifAllRead: Boolean(raw.notifAllRead),
  };
}

async function readFromSupabase(): Promise<PulseAdminStoreState | null> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return null;
  try {
    if (cfg.mode === 'rpc' && cfg.dbSecret) {
      const { data, error } = await cfg.client.rpc('pulse_get_workspace_state', {
        p_secret: cfg.dbSecret,
        p_workspace_id: WORKSPACE_ROW_ID,
      });
      if (error) {
        console.error('[pulseadmin:db] Supabase RPC read failed:', error.message);
        return null;
      }
      if (!data) {
        const seed = createSeedState();
        await writeToSupabase(seed);
        return seed;
      }
      return normalizeState(data as Partial<PulseAdminStoreState>);
    }

    const { data, error } = await cfg.client
      .from('pulse_workspace_state')
      .select('payload')
      .eq('workspace_id', WORKSPACE_ROW_ID)
      .maybeSingle();
    if (error) {
      console.error('[pulseadmin:db] Supabase read failed:', error.message);
      return null;
    }
    if (!data?.payload) {
      const seed = createSeedState();
      await cfg.client
        .from('pulse_workspace_state')
        .upsert({ workspace_id: WORKSPACE_ROW_ID, payload: seed, updated_at: new Date().toISOString() });
      return seed;
    }
    return normalizeState(data.payload as Partial<PulseAdminStoreState>);
  } catch (err) {
    console.error('[pulseadmin:db] Supabase read exception:', err);
    return null;
  }
}

async function writeToSupabase(state: PulseAdminStoreState): Promise<boolean> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return false;
  try {
    if (cfg.mode === 'rpc' && cfg.dbSecret) {
      const { error } = await cfg.client.rpc('pulse_set_workspace_state', {
        p_secret: cfg.dbSecret,
        p_workspace_id: WORKSPACE_ROW_ID,
        p_payload: state,
      });
      if (error) {
        console.error('[pulseadmin:db] Supabase RPC write failed:', error.message);
        return false;
      }
      return true;
    }

    const { error } = await cfg.client.from('pulse_workspace_state').upsert({
      workspace_id: WORKSPACE_ROW_ID,
      payload: state,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      console.error('[pulseadmin:db] Supabase write failed:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[pulseadmin:db] Supabase write exception:', err);
    return false;
  }
}

function readFromFile(): PulseAdminStoreState | null {
  try {
    if (!fs.existsSync(DATA_FILE)) return null;
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return normalizeState(JSON.parse(raw) as Partial<PulseAdminStoreState>);
  } catch {
    return null;
  }
}

function writeToFile(state: PulseAdminStoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore on read-only serverless filesystems (Vercel)
  }
}

export async function getStoreState(): Promise<PulseAdminStoreState> {
  const hasSupabase = Boolean(getSupabaseServerConfig());
  const fromSupabase = await readFromSupabase();
  if (fromSupabase) {
    globalThis.__pulseadminState = fromSupabase;
    return fromSupabase;
  }

  // Fail closed when Supabase is configured in production so outages never silently revert bans/roles to seed state
  if (hasSupabase && process.env.NODE_ENV === 'production') {
    throw new Error('Database temporarily unavailable.');
  }

  if (globalThis.__pulseadminState) {
    return globalThis.__pulseadminState;
  }

  const fromFile = readFromFile();
  if (fromFile) {
    globalThis.__pulseadminState = fromFile;
    return fromFile;
  }

  const seed = createSeedState();
  globalThis.__pulseadminState = seed;
  writeToFile(seed);
  return seed;
}

export async function saveStoreState(next: PulseAdminStoreState): Promise<PulseAdminStoreState> {
  const normalized = normalizeState(next);
  const hasSupabase = Boolean(getSupabaseServerConfig());
  const savedRemote = await writeToSupabase(normalized);
  if (hasSupabase && !savedRemote && process.env.NODE_ENV === 'production') {
    throw new Error('Database write failed.');
  }
  globalThis.__pulseadminState = normalized;
  if (!savedRemote) {
    writeToFile(normalized);
  }
  return normalized;
}

export async function resetStoreState(): Promise<PulseAdminStoreState> {
  const seed = createSeedState();
  return saveStoreState(seed);
}

function readLocalCredentials(): Record<string, UserCredentialRecord> {
  if (globalThis.__pulseadminCredentials) {
    return globalThis.__pulseadminCredentials;
  }
  try {
    if (fs.existsSync(CREDENTIALS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CREDENTIALS_FILE, 'utf8')) as Record<
        string,
        UserCredentialRecord
      >;
      if (parsed && typeof parsed === 'object') {
        globalThis.__pulseadminCredentials = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore local read error
  }
  globalThis.__pulseadminCredentials = {};
  return globalThis.__pulseadminCredentials;
}

function writeLocalCredentials(map: Record<string, UserCredentialRecord>): void {
  globalThis.__pulseadminCredentials = map;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(map, null, 2), 'utf8');
  } catch {
    // Ignore on read-only serverless filesystems
  }
}

export async function getUserCredential(email: string): Promise<UserCredentialRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  const cfg = getSupabaseServerConfig();
  if (cfg) {
    try {
      if (cfg.mode === 'rpc' && cfg.dbSecret) {
        const { data, error } = await cfg.client.rpc('pulse_get_credential', {
          p_secret: cfg.dbSecret,
          p_email: normalized,
        });
        if (!error && data && typeof data === 'object') {
          return data as UserCredentialRecord;
        }
        if (error) {
          console.error('[pulseadmin:db] Supabase credential read failed:', error.message);
        }
      } else if (cfg.mode === 'service_role') {
        const { data, error } = await cfg.client
          .schema('pulse_private')
          .from('credentials')
          .select('email, password_hash, provider, google_sub, updated_at')
          .eq('email', normalized)
          .maybeSingle();
        if (!error && data) {
          return {
            email: data.email,
            passwordHash: data.password_hash ?? null,
            provider: data.provider ?? 'password',
            googleSub: data.google_sub ?? null,
            updatedAt: data.updated_at,
          };
        }
      }
    } catch (err) {
      console.error('[pulseadmin:db] Supabase credential read exception:', err);
    }
  }

  const localMap = readLocalCredentials();
  return localMap[normalized] ?? null;
}

export async function saveUserCredential(input: {
  email: string;
  passwordHash?: string | null;
  provider?: 'password' | 'google' | 'both';
  googleSub?: string | null;
}): Promise<boolean> {
  const normalized = input.email.trim().toLowerCase();
  if (!normalized) return false;

  const provider = input.provider ?? 'password';
  const passwordHash = input.passwordHash ?? null;
  const googleSub = input.googleSub ?? null;

  const cfg = getSupabaseServerConfig();
  let savedRemote = false;

  if (cfg) {
    try {
      if (cfg.mode === 'rpc' && cfg.dbSecret) {
        const { error } = await cfg.client.rpc('pulse_upsert_credential', {
          p_secret: cfg.dbSecret,
          p_email: normalized,
          p_password_hash: passwordHash,
          p_provider: provider,
          p_google_sub: googleSub,
        });
        if (error) {
          console.error('[pulseadmin:db] Supabase credential write failed:', error.message);
        } else {
          savedRemote = true;
        }
      } else if (cfg.mode === 'service_role') {
        const existing = await getUserCredential(normalized);
        const mergedPassword = passwordHash ?? existing?.passwordHash ?? null;
        const mergedSub = googleSub ?? existing?.googleSub ?? null;
        const mergedProvider =
          mergedPassword && mergedSub ? 'both' : provider || existing?.provider || 'password';
        const { error } = await cfg.client
          .schema('pulse_private')
          .from('credentials')
          .upsert({
            email: normalized,
            password_hash: mergedPassword,
            provider: mergedProvider,
            google_sub: mergedSub,
            updated_at: new Date().toISOString(),
          });
        if (!error) savedRemote = true;
      }
    } catch (err) {
      console.error('[pulseadmin:db] Supabase credential write exception:', err);
    }
  }

  if (cfg) {
    return savedRemote;
  }

  const localMap = readLocalCredentials();
  const prev = localMap[normalized];
  const mergedPassword = passwordHash ?? prev?.passwordHash ?? null;
  const mergedSub = googleSub ?? prev?.googleSub ?? null;
  const mergedProvider =
    mergedPassword && mergedSub ? 'both' : provider || prev?.provider || 'password';
  localMap[normalized] = {
    email: normalized,
    passwordHash: mergedPassword,
    provider: mergedProvider,
    googleSub: mergedSub,
    updatedAt: new Date().toISOString(),
  };
  writeLocalCredentials(localMap);

  return true;
}

/**
 * Atomically marks a one-time token (jti) as consumed.
 * Returns true ONLY on first consumption; returns false on replay.
 */
export async function consumeOneTimeToken(jti: string, expUnixSec: number): Promise<boolean> {
  if (!jti || typeof jti !== 'string' || jti.length > 128) return false;
  const expiresAtIso = new Date(expUnixSec * 1000).toISOString();

  const cfg = getSupabaseServerConfig();
  if (cfg) {
    try {
      if (cfg.mode === 'rpc' && cfg.dbSecret) {
        const { data, error } = await cfg.client.rpc('pulse_consume_token', {
          p_secret: cfg.dbSecret,
          p_jti: jti,
          p_expires_at: expiresAtIso,
        });
        if (error) {
          console.error('[pulseadmin:db] Supabase token consume failed:', error.message);
          return false;
        }
        return data === true;
      }
      if (cfg.mode === 'service_role') {
        const { error } = await cfg.client
          .schema('pulse_private')
          .from('used_tokens')
          .insert({ jti, expires_at: expiresAtIso });
        return !error;
      }
    } catch (err) {
      console.error('[pulseadmin:db] Supabase token consume exception:', err);
      return false;
    }
  }

  if (!globalThis.__pulseadminUsedTokens) {
    globalThis.__pulseadminUsedTokens = new Map<string, number>();
  }
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [k, exp] of globalThis.__pulseadminUsedTokens.entries()) {
    if (exp < nowSec) globalThis.__pulseadminUsedTokens.delete(k);
  }
  if (globalThis.__pulseadminUsedTokens.has(jti)) {
    return false;
  }
  globalThis.__pulseadminUsedTokens.set(jti, expUnixSec);
  return true;
}

export function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function nowTimeString(): string {
  const d = new Date();
  return d.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  });
}

export function todayFrDate(): string {
  const d = new Date();
  return d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
}

export function createActivityLog(
  actor: { name: string; initials: string; role: string },
  entry: {
    verb: string;
    targetName: string;
    suffix?: string;
    subtitle: string;
    category: LogCategory;
    changeFrom?: string;
    changeTo?: string;
    reason?: string;
  }
): ActivityLog {
  const t = nowTimeString();
  return {
    id: `evt_${Date.now().toString(36)}_${Math.floor(Math.random() * 900 + 100)}`,
    dateIso: '2026-12-10',
    dayGroup: "Aujourd'hui · 10 déc. 2026",
    actorName: actor.name,
    actorInitials: actor.initials,
    actorRole: actor.role,
    verb: entry.verb,
    targetName: entry.targetName,
    suffix: entry.suffix,
    subtitle: entry.subtitle,
    category: entry.category,
    relativeTime: "à l'instant",
    exactTime: t,
    fullDateTime: `Aujourd'hui à ${t}`,
    changeFrom: entry.changeFrom,
    changeTo: entry.changeTo,
    reason: entry.reason,
  };
}
