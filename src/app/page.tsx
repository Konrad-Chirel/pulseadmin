'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  Check,
  Database,
  ExternalLink,
  KeyRound,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { openCookieSettings } from '@/components/layout/CookieConsent';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ProductDemoPlayer } from '@/components/landing/ProductDemoPlayer';

type RolePreviewKey = 'super_admin' | 'admin' | 'support' | 'user';

const RBAC_PREVIEW: Record<
  RolePreviewKey,
  {
    label: string;
    destination: string;
    summary: string;
    perms: Record<string, boolean>;
  }
> = {
  super_admin: {
    label: 'Super admin',
    destination: '/dashboard (accès intégral)',
    summary:
      'Contrôle total : matrice des rôles, paramètres globaux, sauvegardes et comptes protégés.',
    perms: {
      'Voir les utilisateurs': true,
      'Bloquer ou débloquer un compte': true,
      'Changer les rôles (hors Super admin)': true,
      "Consulter le journal d'activité": true,
      'Exporter les données (CSV)': true,
      'Modifier les paramètres & rôles': true,
    },
  },
  admin: {
    label: 'Admin',
    destination: '/dashboard (exploitation)',
    summary:
      'Gère les utilisateurs au quotidien, envoie les invitations et consulte les journaux.',
    perms: {
      'Voir les utilisateurs': true,
      'Bloquer ou débloquer un compte': true,
      'Changer les rôles (hors Super admin)': true,
      "Consulter le journal d'activité": true,
      'Exporter les données (CSV)': true,
      'Modifier les paramètres & rôles': false,
    },
  },
  support: {
    label: 'Support',
    destination: '/dashboard (lecture & suivi)',
    summary:
      'Consulte les fiches membres et le journal d’activité sans pouvoir suspendre ni modifier les réglages.',
    perms: {
      'Voir les utilisateurs': true,
      'Bloquer ou débloquer un compte': false,
      'Changer les rôles (hors Super admin)': false,
      "Consulter le journal d'activité": true,
      'Exporter les données (CSV)': false,
      'Modifier les paramètres & rôles': false,
    },
  },
  user: {
    label: 'Utilisateur',
    destination: '/espace-membre (isolé)',
    summary:
      'Accède uniquement à son profil, son forfait, sa sécurité et son historique personnel.',
    perms: {
      'Voir les utilisateurs': false,
      'Bloquer ou débloquer un compte': false,
      'Changer les rôles (hors Super admin)': false,
      "Consulter le journal d'activité": false,
      'Exporter les données (CSV)': false,
      'Modifier les paramètres & rôles': false,
    },
  },
};

const CALENDAR_DAYS = [
  { d: 1, active: false },
  { d: 2, active: true },
  { d: 3, active: false },
  { d: 4, active: true },
  { d: 5, active: false },
  { d: 6, active: false },
  { d: 7, active: true },
  { d: 8, active: false },
  { d: 9, active: true },
  { d: 10, selected: true, active: true },
  { d: 11, active: true },
  { d: 12, active: false },
  { d: 13, active: false },
  { d: 14, active: true },
];

export default function LandingPage() {
  const { hydrated, isAuthenticated, hasBackofficeAccess } = usePulseAdmin();
  const [activeRole, setActiveRole] = useState<RolePreviewKey>('admin');

  const roleData = RBAC_PREVIEW[activeRole];
  const activePermsCount = Object.values(roleData.perms).filter(Boolean).length;

  const primaryHref =
    hydrated && isAuthenticated
      ? hasBackofficeAccess
        ? '/dashboard'
        : '/espace-membre'
      : '/connexion';

  const primaryLabel =
    hydrated && isAuthenticated
      ? hasBackofficeAccess
        ? 'Ouvrir le back-office'
        : 'Mon espace membre'
      : 'Accéder à PulseAdmin';

  return (
    <div className="min-h-dvh bg-background text-ink flex flex-col">
      {/* Skip link for keyboard navigation */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-control focus:bg-primary focus:text-on-primary focus:text-[13px] focus:font-semibold"
      >
        Aller au contenu principal
      </a>

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-border-hairline pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span className="w-8 h-8 rounded-badge bg-primary flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(37,71,208,0.28)]">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </span>
            <span className="text-[16px] font-bold tracking-[-0.02em] text-ink">PulseAdmin</span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-7">
            <a
              href="#produit"
              className="text-[13.5px] font-medium text-ink-secondary hover:text-ink transition-colors"
            >
              Aperçu
            </a>
            <a
              href="#roles"
              className="text-[13.5px] font-medium text-ink-secondary hover:text-ink transition-colors"
            >
              Rôles &amp; RBAC
            </a>
            <a
              href="#securite"
              className="text-[13.5px] font-medium text-ink-secondary hover:text-ink transition-colors"
            >
              Sécurité
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href={primaryHref}
              className="h-9 px-4 rounded-control bg-primary text-on-primary text-[13px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
            </Link>
          </div>
        </div>
      </header>

      <main id="contenu" className="flex-1">
        {/* HERO SECTION — Architectural Notebook Grid + Centered Editorial Copy + Widescreen Real-UI Player */}
        <section className="notebook-grid-bg relative overflow-hidden border-b border-border-hairline">
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24 flex flex-col items-center">
            {/* Editorial Headline */}
            <div className="max-w-[740px] text-center flex flex-col items-center gap-5">
              <h1 className="animate-hero-enter text-[34px] sm:text-[48px] lg:text-[56px] leading-[1.06] font-bold tracking-[-0.035em] text-ink">
                Le back-office clair pour piloter vos utilisateurs et vos droits.
              </h1>

              <p className="animate-hero-enter-delay-1 max-w-[600px] text-[15.5px] sm:text-[17px] leading-[1.6] text-ink-secondary">
                Filtrez vos clients, bloquez un compte en un clic, ajustez la matrice RBAC et
                tracez chaque opération dans un journal horodaté persisté sur PostgreSQL.
              </p>

              <div className="animate-hero-enter-delay-2 flex flex-col sm:flex-row items-center justify-center gap-3 pt-1 w-full sm:w-auto">
                <Link
                  href={primaryHref}
                  className="w-full sm:w-auto h-11 px-6 rounded-control bg-primary text-on-primary text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(37,71,208,0.28)]"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </Link>

                <a
                  href="#roles"
                  className="w-full sm:w-auto h-11 px-5 rounded-control bg-surface/90 backdrop-blur-sm border border-border-hairline text-[14px] font-semibold text-ink hover:bg-surface hover:border-border-hover transition-colors inline-flex items-center justify-center"
                >
                  Explorer les rôles
                </a>
              </div>
            </div>

            {/* Widescreen Real-UI Interactive Demo Cinema Stage */}
            <div className="animate-hero-enter-delay-2 relative w-full max-w-[1060px] mt-10 sm:mt-14">
              {/* Subtle Cobalt Ambient Halo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -top-6 h-48 rounded-full bg-primary/12 dark:bg-primary/20 blur-3xl -z-10"
              />
              <ProductDemoPlayer />
            </div>

            {/* Architectural Spec Strip */}
            <dl className="w-full max-w-[1060px] mt-10 grid grid-cols-2 lg:grid-cols-4 border border-border-hairline rounded-card bg-surface/85 backdrop-blur-sm divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
              <div className="px-5 py-4">
                <dt className="text-[11.5px] font-medium text-ink-secondary">Contrôle RBAC</dt>
                <dd className="text-[16px] font-bold text-ink mt-0.5 tabular-nums">
                  4 rôles serveur
                </dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-[11.5px] font-medium text-ink-secondary">Authentification</dt>
                <dd className="text-[16px] font-bold text-ink mt-0.5">scrypt + Google OAuth</dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-[11.5px] font-medium text-ink-secondary">Invitations</dt>
                <dd className="text-[16px] font-bold text-ink mt-0.5">Resend · Liens 7 j</dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-[11.5px] font-medium text-ink-secondary">Persistance</dt>
                <dd className="text-[16px] font-bold text-ink mt-0.5">Supabase PostgreSQL</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* SECTION 2 — Asymmetric Architectural Bento (No generic 3-equal-cards template) */}
        <section id="produit" className="bg-surface py-16 sm:py-24">
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="max-w-[620px] flex flex-col gap-2">
              <h2 className="text-[28px] sm:text-[36px] leading-[1.14] font-bold tracking-[-0.025em] text-ink">
                Tout le pilotage d&apos;exploitation, pensé dans le détail.
              </h2>
              <p className="text-[15px] leading-relaxed text-ink-secondary">
                Chaque écran répond à une tâche précise d&apos;administration, sans bruit visuel
                ni menus superflus.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Bento 1 (Wide 7 cols): Directory & Signed Resend Invitations */}
              <article className="lg:col-span-7 bg-background border border-border-hairline rounded-card p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-border-hover transition-colors">
                <div className="flex flex-col gap-2.5">
                  <div className="inline-flex items-center gap-2 text-[12px] font-mono font-semibold text-primary">
                    <Users className="w-4 h-4" strokeWidth={1.9} />
                    <span>Annuaire &amp; onboarding</span>
                  </div>
                  <h3 className="text-[20px] font-bold tracking-[-0.02em] text-ink">
                    Invitations signées par e-mail et modération instantanée.
                  </h3>
                  <p className="text-[14px] leading-relaxed text-ink-secondary max-w-[520px]">
                    Envoyez un lien d&apos;activation Resend valable 7 jours, approuvez les
                    inscriptions manuelles, changez un rôle ou révoquez toutes les sessions actives
                    d&apos;un compte en un clic.
                  </p>
                </div>

                {/* Miniature Pipeline Visual */}
                <div className="bg-surface border border-border-hairline rounded-[12px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2.5 p-2.5 rounded-[8px] bg-surface-subtle border border-border-hairline">
                    <span className="w-7 h-7 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                      <Mail className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-ink truncate">1. Invitation</p>
                      <p className="text-[10.5px] text-ink-secondary font-mono truncate">
                        Resend · HMAC
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 p-2.5 rounded-[8px] bg-surface-subtle border border-border-hairline">
                    <span className="w-7 h-7 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                      <KeyRound className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-ink truncate">2. Activation</p>
                      <p className="text-[10.5px] text-ink-secondary font-mono truncate">
                        jti unique · scrypt
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 p-2.5 rounded-[8px] bg-success-container/60 border border-success/25">
                    <span className="w-7 h-7 rounded-badge bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-ink truncate">3. Compte actif</p>
                      <p className="text-[10.5px] text-on-success-container font-mono truncate">
                        Session HttpOnly
                      </p>
                    </div>
                  </div>
                </div>
              </article>

              {/* Bento 2 (5 cols): Audit Log & Calendar Picker */}
              <article className="lg:col-span-5 bg-background border border-border-hairline rounded-card p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-border-hover transition-colors">
                <div className="flex flex-col gap-2.5">
                  <div className="inline-flex items-center gap-2 text-[12px] font-mono font-semibold text-primary">
                    <Calendar className="w-4 h-4" strokeWidth={1.9} />
                    <span>Journal d&apos;activité</span>
                  </div>
                  <h3 className="text-[20px] font-bold tracking-[-0.02em] text-ink">
                    Traçabilité par jour, mois et export CSV.
                  </h3>
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    Chaque blocage, promotion de rôle ou modification de réglage consigne son
                    auteur, son motif et son état avant/après, paginé 10 par 10.
                  </p>
                </div>

                {/* Miniature Calendar Strip */}
                <div className="bg-surface border border-border-hairline rounded-[12px] p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-ink">Décembre 2026</span>
                    <span className="font-mono text-[10.5px] text-ink-secondary">
                      10 / page · CSV
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {CALENDAR_DAYS.map((day) => (
                      <div
                        key={day.d}
                        className={`h-7 rounded-[6px] flex flex-col items-center justify-center text-[11px] font-mono tabular-nums ${
                          day.selected
                            ? 'bg-primary text-on-primary font-bold'
                            : 'bg-surface-subtle text-ink-secondary'
                        }`}
                      >
                        <span>{day.d}</span>
                        {day.active && !day.selected && (
                          <span className="w-1 h-1 rounded-full bg-primary mt-0.5" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </article>

              {/* Bento 3 (Full 12 cols): Strict Member vs Back-Office Isolation */}
              <article className="lg:col-span-12 bg-background border border-border-hairline rounded-card p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center hover:border-border-hover transition-colors">
                <div className="lg:col-span-5 flex flex-col gap-2.5">
                  <div className="inline-flex items-center gap-2 text-[12px] font-mono font-semibold text-primary">
                    <Lock className="w-4 h-4" strokeWidth={1.9} />
                    <span>Cloisonnement des espaces</span>
                  </div>
                  <h3 className="text-[20px] font-bold tracking-[-0.02em] text-ink">
                    Un portail membre isolé, distinct du back-office.
                  </h3>
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    À la connexion, les comptes standards sont routés vers leur espace personnel
                    sécurisé sans jamais exposer les données globales, tandis que les équipes
                    autorisées accèdent au back-office selon leur matrice RBAC.
                  </p>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="bg-surface border border-border-hairline rounded-[12px] p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-primary">
                        /espace-membre
                      </span>
                      <span className="px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary text-[10.5px] font-semibold">
                        Utilisateur
                      </span>
                    </div>
                    <p className="text-[13px] text-ink-secondary leading-relaxed">
                      Profil personnel, forfait, changement de mot de passe et journal limité à
                      ses propres événements.
                    </p>
                  </div>

                  <div className="bg-surface border border-primary/30 rounded-[12px] p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-primary">
                        /dashboard
                      </span>
                      <span className="px-2 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash text-[10.5px] font-semibold">
                        Support · Admin · Super admin
                      </span>
                    </div>
                    <p className="text-[13px] text-ink-secondary leading-relaxed">
                      Indicateurs temps réel, modération des comptes, rôles granulaires, paramètres
                      d&apos;accès et sauvegardes JSON.
                    </p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 3 — Deep Cobalt Notebook-Grid RBAC Section */}
        <section
          id="roles"
          className="cobalt-grid-bg text-white py-16 sm:py-24 border-y border-white/10"
        >
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-[600px] flex flex-col gap-2">
                <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.06em] text-[#A5B8FF]">
                  Contrôle d&apos;accès serveur (RBAC)
                </span>
                <h2 className="text-[28px] sm:text-[36px] leading-[1.14] font-bold tracking-[-0.025em] text-white">
                  Des permissions réellement appliquées côté API et interface.
                </h2>
              </div>

              {/* Interactive Role Selector Tabs */}
              <div
                role="tablist"
                aria-label="Inspecter les permissions par rôle"
                className="flex flex-wrap gap-2"
              >
                {(Object.keys(RBAC_PREVIEW) as RolePreviewKey[]).map((key) => {
                  const active = activeRole === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveRole(key)}
                      className={`h-10 px-4 rounded-control text-[13px] font-semibold transition-all duration-200 ${
                        active
                          ? 'bg-white text-[#142561] shadow-[0_6px_20px_rgba(0,0,0,0.22)]'
                          : 'bg-white/10 text-[#DCE6FF] border border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {RBAC_PREVIEW[key].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Translucent Deep-Cobalt Glass Panel */}
            <div
              key={activeRole}
              className="animate-scene-in bg-[#0B1742]/75 backdrop-blur-md border border-white/15 rounded-[16px] p-5 sm:p-7 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-badge bg-white/10 border border-white/15 text-[#C7D4FA] font-mono text-[12px] font-semibold">
                    <UserCheck className="w-3.5 h-3.5 text-[#7DA2FF]" />
                    <span>{roleData.destination}</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-badge bg-white/[0.07] border border-white/10 text-[#A5B8FF] font-mono text-[11.5px] font-semibold tabular-nums">
                    {activePermsCount}/6 droits
                  </span>
                </div>

                <h3 className="text-[22px] font-bold tracking-[-0.02em] text-white">
                  Rôle {roleData.label}
                </h3>
                <p className="text-[14px] leading-relaxed text-[#C7D4FA]">{roleData.summary}</p>
                <div className="pt-2">
                  <Link
                    href={primaryHref}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-white hover:text-[#C7D4FA] underline underline-offset-4 transition-colors"
                  >
                    <span>Tester votre accès maintenant</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Object.entries(roleData.perms).map(([label, allowed]) => (
                  <div
                    key={label}
                    className={`px-3.5 py-3 rounded-[10px] border flex items-center justify-between gap-3 transition-colors duration-200 ${
                      allowed
                        ? 'bg-white/[0.08] border-white/15 text-white'
                        : 'bg-white/[0.03] border-white/[0.08] text-[#9FB0E0]'
                    }`}
                  >
                    <span className="text-[13px] font-semibold">{label}</span>
                    {allowed ? (
                      <span className="w-6 h-6 rounded-full bg-emerald-400/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                    ) : (
                      <span className="w-6 h-6 rounded-full bg-rose-400/15 border border-rose-400/30 text-rose-300 flex items-center justify-center shrink-0">
                        <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4 — Architectural Engineering Specification Ledger on Notebook Grid */}
        <section id="securite" className="notebook-grid-bg py-16 sm:py-24">
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="max-w-[640px] flex flex-col gap-2">
              <h2 className="text-[28px] sm:text-[36px] leading-[1.14] font-bold tracking-[-0.025em] text-ink">
                Construit pour résister aux conditions réelles de production.
              </h2>
              <p className="text-[15px] leading-relaxed text-ink-secondary">
                Sécurité vérifiée côté serveur sur chaque route API, de l&apos;authentification
                jusqu&apos;à la base PostgreSQL.
              </p>
            </div>

            <div className="bg-surface/90 backdrop-blur-sm border border-border-hairline rounded-[16px] grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-border-hairline overflow-hidden shadow-card">
              <div className="p-6 sm:p-7 flex items-start gap-4 md:border-b md:border-r border-border-hairline">
                <span className="font-mono text-[12px] font-bold text-primary bg-primary-wash px-2 py-1 rounded-badge shrink-0">
                  01
                </span>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-primary shrink-0" strokeWidth={1.9} />
                    <h3 className="text-[16px] font-bold text-ink">
                      Sessions signées &amp; révocation instantanée
                    </h3>
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    Mots de passe hachés en <code className="font-mono text-[12px]">scrypt</code>{' '}
                    avec sel unique, cookies <code className="font-mono text-[12px]">HttpOnly</code>{' '}
                    signés HMAC-SHA256, Google OAuth 2.0 vérifié et invalidation immédiate via{' '}
                    <code className="font-mono text-[12px]">sessionVersion</code>.
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-7 flex items-start gap-4 md:border-b border-border-hairline">
                <span className="font-mono text-[12px] font-bold text-primary bg-primary-wash px-2 py-1 rounded-badge shrink-0">
                  02
                </span>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary shrink-0" strokeWidth={1.9} />
                    <h3 className="text-[16px] font-bold text-ink">
                      Jetons à usage unique strict
                    </h3>
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    Chaque invitation, lien magique ou réinitialisation embarque un identifiant{' '}
                    <code className="font-mono text-[12px]">jti</code> consommé atomiquement en
                    base : aucun lien intercepté ne peut être rejoué.
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-7 flex items-start gap-4 md:border-r border-border-hairline">
                <span className="font-mono text-[12px] font-bold text-primary bg-primary-wash px-2 py-1 rounded-badge shrink-0">
                  03
                </span>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-primary shrink-0" strokeWidth={1.9} />
                    <h3 className="text-[16px] font-bold text-ink">
                      PostgreSQL isolé &amp; fail-closed
                    </h3>
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    Persistance Supabase (<code className="font-mono text-[12px]">eu-west-1</code>)
                    avec Row Level Security activé, schéma privé{' '}
                    <code className="font-mono text-[12px]">pulse_private</code> inaccessible au
                    navigateur et mode fail-closed en production.
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-7 flex items-start gap-4">
                <span className="font-mono text-[12px] font-bold text-primary bg-primary-wash px-2 py-1 rounded-badge shrink-0">
                  04
                </span>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-primary shrink-0" strokeWidth={1.9} />
                    <h3 className="text-[16px] font-bold text-ink">
                      Défense HTTP, CSRF &amp; anti brute-force
                    </h3>
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    En-têtes <code className="font-mono text-[12px]">CSP</code> et{' '}
                    <code className="font-mono text-[12px]">HSTS</code>, vérification{' '}
                    <code className="font-mono text-[12px]">Origin</code> sur toutes les mutations,
                    verrouillage anti brute-force et honeypot anti-spam.
                  </p>
                </div>
              </div>
            </div>

            {/* Closing CTA Card */}
            <div className="mt-4 cobalt-grid-bg text-white rounded-[16px] p-7 sm:p-10 border border-white/15 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-[560px] flex flex-col gap-2">
                <h2 className="text-[24px] sm:text-[30px] leading-tight font-bold tracking-[-0.025em] text-white">
                  Prêt à explorer PulseAdmin en conditions réelles ?
                </h2>
                <p className="text-[14.5px] text-[#C7D4FA] leading-relaxed">
                  Créez un compte membre en quelques secondes ou connectez-vous avec votre accès
                  administrateur.
                </p>
              </div>

              <Link
                href={primaryHref}
                className="h-11 px-6 rounded-control bg-white text-[#142561] text-[14px] font-semibold hover:bg-[#EEF2FF] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.22)]"
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Equal-Edge Footer */}
      <footer className="border-t border-border-hairline bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-ink-secondary">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-[6px] bg-primary flex items-center justify-center shrink-0">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </span>
            <span className="font-semibold text-ink">PulseAdmin</span>
            <span>· Conçu par Konrad Chirel</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/confidentialite" className="hover:text-ink hover:underline">
              Confidentialité
            </Link>
            <Link href="/cgu" className="hover:text-ink hover:underline">
              CGU
            </Link>
            <button
              type="button"
              onClick={openCookieSettings}
              className="hover:text-ink hover:underline"
            >
              Cookies
            </button>
            <a
              href="https://github.com/Konrad-Chirel/pulseadmin"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-ink hover:underline"
            >
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
