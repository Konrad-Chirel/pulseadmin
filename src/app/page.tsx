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
  Mail,
  Shield,
  ShieldCheck,
  Sliders,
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

export default function LandingPage() {
  const { hydrated, isAuthenticated, hasBackofficeAccess } = usePulseAdmin();
  const [activeRole, setActiveRole] = useState<RolePreviewKey>('admin');

  const roleData = RBAC_PREVIEW[activeRole];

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
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border-hairline pt-[env(safe-area-inset-top)]">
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
              Produit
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
        {/* HERO SECTION — Animated Walkthrough Demo + Crisp Copy */}
        <section className="max-w-[1160px] mx-auto px-5 sm:px-8 pt-10 pb-16 sm:pt-14 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              <div className="animate-hero-enter inline-flex items-center gap-2 px-3 py-1 rounded-badge bg-primary-wash text-on-primary-wash text-[12px] font-semibold w-fit">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                <span>Back-office SaaS · RBAC &amp; Audit temps réel</span>
              </div>

              <h1 className="animate-hero-enter-delay-1 text-[34px] sm:text-[42px] lg:text-[46px] leading-[1.09] font-bold tracking-[-0.03em] text-ink">
                Le back-office clair pour piloter vos utilisateurs et vos droits.
              </h1>

              <p className="animate-hero-enter-delay-2 text-[15px] sm:text-[16px] leading-[1.6] text-ink-secondary">
                Filtrez vos clients, bloquez un compte en un clic, ajustez les permissions RBAC et
                suivez chaque action dans un journal horodaté — persisté sur PostgreSQL.
              </p>

              <div className="animate-hero-enter-delay-2 flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <Link
                  href={primaryHref}
                  className="h-11 px-5 rounded-control bg-primary text-on-primary text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(37,71,208,0.24)]"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </Link>

                <a
                  href="#roles"
                  className="h-11 px-4 rounded-control bg-surface border border-border-hairline text-[14px] font-semibold text-ink hover:bg-surface-subtle hover:border-border-hover transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Explorer les rôles</span>
                </a>
              </div>

              <dl className="animate-hero-enter-delay-2 grid grid-cols-3 gap-4 pt-4 border-t border-border-hairline">
                <div>
                  <dt className="text-[11.5px] font-medium text-ink-secondary">Rôles RBAC</dt>
                  <dd className="text-[18px] font-bold text-ink tabular-nums mt-0.5">4 niveaux</dd>
                </div>
                <div>
                  <dt className="text-[11.5px] font-medium text-ink-secondary">Auth &amp; OAuth</dt>
                  <dd className="text-[18px] font-bold text-ink mt-0.5">scrypt + Google</dd>
                </div>
                <div>
                  <dt className="text-[11.5px] font-medium text-ink-secondary">Persistance</dt>
                  <dd className="text-[18px] font-bold text-ink mt-0.5">PostgreSQL</dd>
                </div>
              </dl>
            </div>

            {/* Right Column: Fluid Animated Product Walkthrough Player */}
            <div className="lg:col-span-7 animate-hero-enter-delay-1">
              <ProductDemoPlayer />
            </div>
          </div>
        </section>

        {/* SECTION 2 — 3 Core Product Pillars */}
        <section
          id="produit"
          className="border-t border-border-hairline bg-surface py-16 sm:py-24"
        >
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="max-w-[640px] flex flex-col gap-2.5">
              <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.06em] text-primary">
                Fonctionnalités clés
              </span>
              <h2 className="text-[28px] sm:text-[34px] leading-[1.16] font-bold tracking-[-0.025em] text-ink">
                Tout le pilotage d&apos;exploitation, sans surcharge visuelle.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Pillar 1 */}
              <article className="group bg-background border border-border-hairline rounded-card p-6 flex flex-col justify-between gap-6 hover:-translate-y-1 hover:border-primary/35 hover:shadow-elevated transition-all duration-200">
                <div className="flex flex-col gap-3">
                  <span className="w-10 h-10 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                    <Users className="w-5 h-5" strokeWidth={1.8} />
                  </span>
                  <h3 className="text-[18px] font-bold tracking-[-0.015em] text-ink">
                    Annuaire &amp; invitations e-mail
                  </h3>
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    Invitez des membres par lien signé Resend, filtrez par statut ou forfait,
                    approuvez les inscriptions manuelles et révoquez une session active en un clic.
                  </p>
                </div>

                <div className="bg-surface border border-border-hairline rounded-[10px] p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mail className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-[12.5px] font-semibold text-ink truncate">
                      Lien d&apos;activation signé (7 j)
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-badge bg-success-container text-on-success-container font-mono text-[11px] font-semibold shrink-0">
                    Resend
                  </span>
                </div>
              </article>

              {/* Pillar 2 */}
              <article className="group bg-background border border-border-hairline rounded-card p-6 flex flex-col justify-between gap-6 hover:-translate-y-1 hover:border-primary/35 hover:shadow-elevated transition-all duration-200">
                <div className="flex flex-col gap-3">
                  <span className="w-10 h-10 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                    <Calendar className="w-5 h-5" strokeWidth={1.8} />
                  </span>
                  <h3 className="text-[18px] font-bold tracking-[-0.015em] text-ink">
                    Journal d&apos;audit &amp; calendrier
                  </h3>
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    Chaque changement de rôle, suspension ou alerte sécurité est tracé avec son
                    auteur, son motif et son différentiel avant/après, filtrable par jour ou par mois.
                  </p>
                </div>

                <div className="bg-surface border border-border-hairline rounded-[10px] p-3.5 flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-ink-secondary">
                    Période sélectionnée
                  </span>
                  <span className="px-2 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash font-mono text-[11px] font-semibold">
                    10 / page · CSV
                  </span>
                </div>
              </article>

              {/* Pillar 3 */}
              <article className="group bg-background border border-border-hairline rounded-card p-6 flex flex-col justify-between gap-6 hover:-translate-y-1 hover:border-primary/35 hover:shadow-elevated transition-all duration-200">
                <div className="flex flex-col gap-3">
                  <span className="w-10 h-10 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                    <Sliders className="w-5 h-5" strokeWidth={1.8} />
                  </span>
                  <h3 className="text-[18px] font-bold tracking-[-0.015em] text-ink">
                    Paramètres &amp; mode maintenance
                  </h3>
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    Basculez entre inscription ouverte, validation manuelle ou sur invitation,
                    restreignez les domaines e-mail, régénérez la clé API et exportez en JSON.
                  </p>
                </div>

                <div className="bg-surface border border-border-hairline rounded-[10px] p-3.5 flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-ink">
                    Mode d&apos;inscription
                  </span>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    Ouvert · Manuel · Invité
                  </span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 3 — Deep Cobalt RBAC Showcase (Harmonious translucent dark-cobalt panel — zero stark white box!) */}
        <section
          id="roles"
          className="cobalt-grid-bg text-white py-16 sm:py-24 border-y border-white/10"
        >
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-[600px] flex flex-col gap-2.5">
                <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.06em] text-[#A5B8FF]">
                  Contrôle d&apos;accès serveur (RBAC)
                </span>
                <h2 className="text-[28px] sm:text-[34px] leading-[1.16] font-bold tracking-[-0.025em] text-white">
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

            {/* Translucent Deep-Cobalt Glass Panel (harmonizes smoothly with the cobalt band) */}
            <div
              key={activeRole}
              className="animate-scene-in bg-[#0B1742]/75 backdrop-blur-md border border-white/15 rounded-[16px] p-5 sm:p-7 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-badge bg-white/10 border border-white/15 text-[#C7D4FA] font-mono text-[12px] font-semibold w-fit">
                  <UserCheck className="w-3.5 h-3.5 text-[#7DA2FF]" />
                  <span>{roleData.destination}</span>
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

        {/* SECTION 4 — Security Architecture Facts */}
        <section id="securite" className="max-w-[1160px] mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <div className="flex flex-col gap-10">
            <div className="max-w-[640px] flex flex-col gap-2.5">
              <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.06em] text-primary">
                Ingénierie &amp; Sécurité
              </span>
              <h2 className="text-[28px] sm:text-[34px] leading-[1.16] font-bold tracking-[-0.025em] text-ink">
                Construit pour résister aux conditions réelles de production.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-surface border border-border-hairline rounded-card p-6 flex items-start gap-4 hover:-translate-y-0.5 hover:border-border-hover hover:shadow-elevated transition-all duration-200">
                <span className="w-10 h-10 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-bold text-ink">
                    Sessions signées &amp; révocation instantanée
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    Mots de passe hachés en <code className="font-mono text-[12px]">scrypt</code>{' '}
                    avec sel unique, cookies <code className="font-mono text-[12px]">HttpOnly</code>{' '}
                    signés HMAC-SHA256, Google OAuth 2.0 vérifié et invalidation immédiate via{' '}
                    <code className="font-mono text-[12px]">sessionVersion</code>.
                  </p>
                </div>
              </div>

              <div className="bg-surface border border-border-hairline rounded-card p-6 flex items-start gap-4 hover:-translate-y-0.5 hover:border-border-hover hover:shadow-elevated transition-all duration-200">
                <span className="w-10 h-10 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-bold text-ink">
                    Jetons à usage unique strict
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    Chaque invitation, lien magique ou réinitialisation embarque un identifiant{' '}
                    <code className="font-mono text-[12px]">jti</code> consommé atomiquement en
                    base : aucun lien intercepté ne peut être rejoué.
                  </p>
                </div>
              </div>

              <div className="bg-surface border border-border-hairline rounded-card p-6 flex items-start gap-4 hover:-translate-y-0.5 hover:border-border-hover hover:shadow-elevated transition-all duration-200">
                <span className="w-10 h-10 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                  <Database className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-bold text-ink">
                    PostgreSQL isolé &amp; fail-closed
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    Persistance Supabase (<code className="font-mono text-[12px]">eu-west-1</code>)
                    avec Row Level Security activé, schéma privé{' '}
                    <code className="font-mono text-[12px]">pulse_private</code> inaccessible au
                    navigateur et mode fail-closed en production.
                  </p>
                </div>
              </div>

              <div className="bg-surface border border-border-hairline rounded-card p-6 flex items-start gap-4 hover:-translate-y-0.5 hover:border-border-hover hover:shadow-elevated transition-all duration-200">
                <span className="w-10 h-10 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-bold text-ink">
                    Défense HTTP, CSRF &amp; anti brute-force
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    En-têtes <code className="font-mono text-[12px]">CSP</code> et{' '}
                    <code className="font-mono text-[12px]">HSTS</code>, vérification{' '}
                    <code className="font-mono text-[12px]">Origin</code> sur toutes les mutations,
                    verrouillage anti brute-force et honeypot anti-spam.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CLOSING CTA SECTION */}
        <section className="max-w-[1160px] mx-auto px-5 sm:px-8 pb-16 sm:pb-24">
          <div className="bg-surface border border-border-hairline rounded-[16px] p-7 sm:p-10 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-[560px] flex flex-col gap-2">
              <h2 className="text-[24px] sm:text-[28px] leading-tight font-bold tracking-[-0.02em] text-ink">
                Prêt à découvrir PulseAdmin ?
              </h2>
              <p className="text-[14.5px] text-ink-secondary leading-relaxed">
                Créez un compte membre gratuitement en quelques secondes ou connectez-vous avec
                votre accès administrateur.
              </p>
            </div>

            <Link
              href={primaryHref}
              className="h-11 px-6 rounded-control bg-primary text-on-primary text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shrink-0"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </Link>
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
