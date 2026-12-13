-- PulseAdmin — Schéma PostgreSQL / Supabase (prêt pour production avec RLS)
-- À exécuter dans Supabase SQL Editor lors du passage en base distante.

create table if not exists public.pulse_roles (
  id text primary key,
  name text not null,
  description text not null,
  is_system boolean not null default false,
  is_default boolean not null default false,
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.pulse_users (
  id text primary key,
  full_name text not null,
  email text not null unique,
  role_id text not null references public.pulse_roles(id),
  status text not null check (status in ('Actif', 'Suspendu', 'En attente', 'Invité')),
  plan text not null check (plan in ('Free', 'Pro', 'Team')),
  country text not null default 'France',
  device text not null default 'Chrome · macOS',
  sessions_month integer not null default 0,
  completed_courses integer not null default 0,
  support_tickets integer not null default 0,
  registered_at timestamptz not null default now(),
  last_active_at timestamptz
);

create table if not exists public.pulse_activity_logs (
  id text primary key,
  actor_name text not null,
  actor_initials text not null,
  actor_role text not null,
  action_verb text not null,
  target_label text not null,
  subtitle text not null,
  category text not null check (category in ('Rôles', 'Sécurité', 'Comptes', 'Connexions', 'Paramètres', 'Facturation')),
  change_from text,
  change_to text,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.pulse_settings (
  workspace_id text primary key default 'nova-learn-prod',
  product_name text not null default 'Nova Learn',
  custom_domain text not null default 'app.novalearn.fr',
  support_email text not null default 'support@novalearn.fr',
  locale_timezone text not null default 'Français · Europe/Paris',
  access_mode text not null default 'open' check (access_mode in ('open', 'manual', 'invite')),
  auth_methods jsonb not null default '{"emailPassword":true,"googleOAuth":true,"magicLink":false,"admin2FA":true}'::jsonb,
  allowed_domains text[] not null default array['@novalearn.io', '@studio.io'],
  restrict_domains boolean not null default false,
  maintenance_mode boolean not null default false,
  maintenance_window text not null default '14/12/2026 · 02:00',
  updated_at timestamptz not null default now()
);

-- Activer Row Level Security (accès direct bloqué côté client ; accès uniquement serveur)
alter table public.pulse_roles enable row level security;
alter table public.pulse_users enable row level security;
alter table public.pulse_activity_logs enable row level security;
alter table public.pulse_settings enable row level security;
revoke all on table public.pulse_roles, public.pulse_users, public.pulse_activity_logs, public.pulse_settings from public, anon, authenticated;

-- Table d'état synchronisé utilisée par le backend Next.js (/api/*)
-- Accès direct bloqué côté client (RLS actif + REVOKE ALL) ; lecture/écriture via
-- service_role ou fonctions RPC SECURITY DEFINER protégées par secret serveur SHA-256.
create schema if not exists pulse_private;
revoke all on schema pulse_private from public, anon, authenticated;

create table if not exists pulse_private.config (
  key text primary key,
  value_sha256 text not null,
  updated_at timestamptz not null default now()
);
alter table pulse_private.config enable row level security;
revoke all on table pulse_private.config from public, anon, authenticated;

create table if not exists public.pulse_workspace_state (
  workspace_id text primary key default 'nova-learn-prod',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.pulse_workspace_state enable row level security;
revoke all on table public.pulse_workspace_state from public, anon, authenticated;

create or replace function public.pulse_get_workspace_state(
  p_secret text,
  p_workspace_id text default 'nova-learn-prod'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_given text;
  v_payload jsonb;
begin
  select value_sha256 into v_expected
  from pulse_private.config
  where key = 'api_secret';

  v_given := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_secret, ''), 'UTF8')),
    'hex'
  );

  if v_expected is null or v_given is distinct from v_expected then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  select payload into v_payload
  from public.pulse_workspace_state
  where workspace_id = p_workspace_id;

  return v_payload;
end;
$$;

create or replace function public.pulse_set_workspace_state(
  p_secret text,
  p_workspace_id text,
  p_payload jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_given text;
begin
  select value_sha256 into v_expected
  from pulse_private.config
  where key = 'api_secret';

  v_given := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_secret, ''), 'UTF8')),
    'hex'
  );

  if v_expected is null or v_given is distinct from v_expected then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  insert into public.pulse_workspace_state (workspace_id, payload, updated_at)
  values (p_workspace_id, p_payload, now())
  on conflict (workspace_id) do update
    set payload = excluded.payload,
        updated_at = now();

  return true;
end;
$$;

revoke all on function public.pulse_get_workspace_state(text, text) from public;
revoke all on function public.pulse_set_workspace_state(text, text, jsonb) from public;
grant execute on function public.pulse_get_workspace_state(text, text) to anon, authenticated, service_role;
grant execute on function public.pulse_set_workspace_state(text, text, jsonb) to anon, authenticated, service_role;

-- Identifiants hachés (scrypt) et liaisons Google OAuth — stockés dans le schéma privé
create table if not exists pulse_private.credentials (
  email text primary key,
  password_hash text,
  provider text not null default 'password',
  google_sub text,
  updated_at timestamptz not null default now()
);

alter table pulse_private.credentials enable row level security;
revoke all on table pulse_private.credentials from public, anon, authenticated;

create or replace function public.pulse_get_credential(
  p_secret text,
  p_email text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_given text;
  v_row jsonb;
begin
  select value_sha256 into v_expected
  from pulse_private.config
  where key = 'api_secret';

  v_given := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_secret, ''), 'UTF8')),
    'hex'
  );

  if v_expected is null or v_given is distinct from v_expected then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'email', c.email,
    'passwordHash', c.password_hash,
    'provider', c.provider,
    'googleSub', c.google_sub,
    'updatedAt', c.updated_at
  )
  into v_row
  from pulse_private.credentials c
  where c.email = lower(trim(p_email));

  return v_row;
end;
$$;

create or replace function public.pulse_upsert_credential(
  p_secret text,
  p_email text,
  p_password_hash text,
  p_provider text default 'password',
  p_google_sub text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_given text;
begin
  select value_sha256 into v_expected
  from pulse_private.config
  where key = 'api_secret';

  v_given := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_secret, ''), 'UTF8')),
    'hex'
  );

  if v_expected is null or v_given is distinct from v_expected then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  insert into pulse_private.credentials (email, password_hash, provider, google_sub, updated_at)
  values (
    lower(trim(p_email)),
    p_password_hash,
    coalesce(nullif(trim(p_provider), ''), 'password'),
    p_google_sub,
    now()
  )
  on conflict (email) do update
    set password_hash = coalesce(excluded.password_hash, pulse_private.credentials.password_hash),
        provider = case
          when excluded.provider = 'google' and pulse_private.credentials.password_hash is not null then 'both'
          when excluded.provider = 'password' and pulse_private.credentials.google_sub is not null then 'both'
          else excluded.provider
        end,
        google_sub = coalesce(excluded.google_sub, pulse_private.credentials.google_sub),
        updated_at = now();

  return true;
end;
$$;

revoke all on function public.pulse_get_credential(text, text) from public;
revoke all on function public.pulse_upsert_credential(text, text, text, text, text) from public;
grant execute on function public.pulse_get_credential(text, text) to anon, authenticated, service_role;
grant execute on function public.pulse_upsert_credential(text, text, text, text, text) to anon, authenticated, service_role;

-- Suivi des jetons à usage unique (invitation, réinitialisation, lien magique)
create table if not exists pulse_private.used_tokens (
  jti text primary key,
  expires_at timestamptz not null,
  consumed_at timestamptz not null default now()
);

alter table pulse_private.used_tokens enable row level security;
revoke all on table pulse_private.used_tokens from public, anon, authenticated;

create or replace function public.pulse_consume_token(
  p_secret text,
  p_jti text,
  p_expires_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_given text;
  v_inserted int;
begin
  select value_sha256 into v_expected
  from pulse_private.config
  where key = 'api_secret';

  v_given := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_secret, ''), 'UTF8')),
    'hex'
  );

  if v_expected is null or v_given is distinct from v_expected then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  delete from pulse_private.used_tokens where expires_at < now();

  insert into pulse_private.used_tokens (jti, expires_at, consumed_at)
  values (p_jti, p_expires_at, now())
  on conflict (jti) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end;
$$;

revoke all on function public.pulse_consume_token(text, text, timestamptz) from public;
grant execute on function public.pulse_consume_token(text, text, timestamptz) to anon, authenticated, service_role;
