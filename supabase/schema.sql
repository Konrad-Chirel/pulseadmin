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

-- Activer Row Level Security (accès réservé aux administrateurs authentifiés)
alter table public.pulse_roles enable row level security;
alter table public.pulse_users enable row level security;
alter table public.pulse_activity_logs enable row level security;
alter table public.pulse_settings enable row level security;

create policy "Admins authentifiés - lecture rôles" on public.pulse_roles
  for all to authenticated using (true) with check (true);
create policy "Admins authentifiés - gestion utilisateurs" on public.pulse_users
  for all to authenticated using (true) with check (true);
create policy "Admins authentifiés - journal d'activité" on public.pulse_activity_logs
  for all to authenticated using (true) with check (true);
create policy "Admins authentifiés - paramètres" on public.pulse_settings
  for all to authenticated using (true) with check (true);

-- Table d'état synchronisé utilisée par le backend Next.js (/api/*)
create table if not exists public.pulse_workspace_state (
  workspace_id text primary key default 'nova-learn-prod',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.pulse_workspace_state enable row level security;

create policy "Backend PulseAdmin - état espace" on public.pulse_workspace_state
  for all using (true) with check (true);
