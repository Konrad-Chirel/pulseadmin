'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  ExternalLink,
  KeyRound,
  LayoutGrid,
  Lock,
  Mail,
  Shield,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { openCookieSettings } from '@/components/layout/CookieConsent';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ProductDemoPlayer } from '@/components/landing/ProductDemoPlayer';
import { ScrollReveal } from '@/components/landing/ScrollReveal';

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

const WEEKDAYS = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];

// December 2026 starts on Tuesday (1 leading day from Nov 30)
const DEC_2026_CELLS: Array<{
  day: number;
  inMonth: boolean;
  events?: { count: number; tone: 'primary' | 'danger' | 'success'; label: string };
}> = [
  { day: 30, inMonth: false },
  { day: 1, inMonth: true },
  {
    day: 2,
    inMonth: true,
    events: { count: 2, tone: 'success', label: '2 invitations activées via Resend' },
  },
  { day: 3, inMonth: true },
  {
    day: 4,
    inMonth: true,
    events: { count: 3, tone: 'primary', label: 'Matrice Support ajustée (2/6)' },
  },
  { day: 5, inMonth: true },
  { day: 6, inMonth: true },
  {
    day: 7,
    inMonth: true,
    events: { count: 1, tone: 'success', label: 'Compte Awa Diallo approuvé' },
  },
  { day: 8, inMonth: true },
  { day: 9, inMonth: true },
  {
    day: 10,
    inMonth: true,
    events: { count: 4, tone: 'danger', label: 'Marc Dupont suspendu · session révoquée' },
  },
  { day: 11, inMonth: true },
  { day: 12, inMonth: true },
  { day: 13, inMonth: true },
  {
    day: 14,
    inMonth: true,
    events: { count: 2, tone: 'primary', label: 'Export CSV des 28 derniers jours' },
  },
  { day: 15, inMonth: true },
  {
    day: 16,
    inMonth: true,
    events: { count: 3, tone: 'success', label: 'Clé API régénérée · backup JSON' },
  },
  { day: 17, inMonth: true },
  { day: 18, inMonth: true },
  { day: 19, inMonth: true },
  { day: 20, inMonth: true },
];

const SECURITY_SPECS = [
  {
    index: '01',
    icon: KeyRound,
    title: 'Sessions signées & révocation instantanée',
    content: (
      <>
        Mots de passe hachés en <code className="font-mono text-[12px]">scrypt</code> avec sel
        unique, cookies <code className="font-mono text-[12px]">HttpOnly</code> signés
        HMAC-SHA256, Google OAuth 2.0 vérifié et invalidation immédiate via{' '}
        <code className="font-mono text-[12px]">sessionVersion</code>.
      </>
    ),
  },
  {
    index: '02',
    icon: ShieldCheck,
    title: 'Jetons à usage unique strict',
    content: (
      <>
        Chaque invitation, lien magique ou réinitialisation embarque un identifiant{' '}
        <code className="font-mono text-[12px]">jti</code> consommé atomiquement en base : aucun
        lien intercepté ne peut être rejoué.
      </>
    ),
  },
  {
    index: '03',
    icon: Database,
    title: 'PostgreSQL isolé & fail-closed',
    content: (
      <>
        Persistance Supabase (<code className="font-mono text-[12px]">eu-west-1</code>) avec Row
        Level Security activé, schéma privé{' '}
        <code className="font-mono text-[12px]">pulse_private</code> inaccessible au navigateur et
        mode fail-closed en production.
      </>
    ),
  },
  {
    index: '04',
    icon: Shield,
    title: 'Défense HTTP, CSRF & anti brute-force',
    content: (
      <>
        En-têtes <code className="font-mono text-[12px]">CSP</code> et{' '}
        <code className="font-mono text-[12px]">HSTS</code>, vérification{' '}
        <code className="font-mono text-[12px]">Origin</code> sur toutes les mutations,
        verrouillage anti brute-force et honeypot anti-spam.
      </>
    ),
  },
];

export default function LandingPage() {
  const { hydrated, isAuthenticated, hasBackofficeAccess } = usePulseAdmin();
  const [activeRole, setActiveRole] = useState<RolePreviewKey>('admin');
  const [selectedDay, setSelectedDay] = useState<number>(10);
  const [highlightedSpace, setHighlightedSpace] = useState<'member' | 'admin'>('admin');

  const roleData = RBAC_PREVIEW[activeRole];
  const activePermsCount = Object.values(roleData.perms).filter(Boolean).length;
  const selectedDayMeta = DEC_2026_CELLS.find((c) => c.inMonth && c.day === selectedDay);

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

  const primaryLabelMobile =
    hydrated && isAuthenticated
      ? hasBackofficeAccess
        ? 'Back-office'
        : 'Mon espace'
      : 'Connexion';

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
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-2.5 sm:gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 sm:gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background shrink-0"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-badge bg-primary flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(37,71,208,0.28)]">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="sm:w-[17px] sm:h-[17px]"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </span>
            <span className="text-[15px] sm:text-[16px] font-bold tracking-[-0.02em] text-ink">
              PulseAdmin
            </span>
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

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            <Link
              href={primaryHref}
              className="h-8 sm:h-9 px-3 sm:px-4 rounded-control bg-primary text-on-primary text-[12px] sm:text-[13px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="sm:hidden">{primaryLabelMobile}</span>
              <span className="hidden sm:inline">{primaryLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
            </Link>
          </div>
        </div>
      </header>

      <main id="contenu" className="flex-1">
        {/* HERO SECTION — Animated Notebook Grid + Centered Editorial Copy + Widescreen Real-UI Player */}
        <section className="notebook-grid-bg border-b border-border-hairline">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-9 pb-12 sm:pt-16 sm:pb-24 flex flex-col items-center">
            {/* Editorial Headline */}
            <div className="max-w-[740px] text-center flex flex-col items-center gap-4 sm:gap-5">
              <h1 className="animate-hero-enter text-[28px] sm:text-[46px] lg:text-[56px] leading-[1.12] sm:leading-[1.06] font-bold tracking-[-0.03em] sm:tracking-[-0.035em] text-ink">
                Le back-office clair pour piloter vos utilisateurs et vos droits.
              </h1>

              <p className="animate-hero-enter-delay-1 max-w-[600px] text-[14px] sm:text-[17px] leading-[1.55] sm:leading-[1.6] text-ink-secondary">
                Filtrez vos clients, bloquez un compte en un clic, ajustez la matrice RBAC et
                tracez chaque opération dans un journal horodaté persisté sur PostgreSQL.
              </p>

              <div className="animate-hero-enter-delay-2 flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 pt-1 w-full sm:w-auto">
                <Link
                  href={primaryHref}
                  className="w-full sm:w-auto h-10 sm:h-11 px-5 sm:px-6 rounded-control bg-primary text-on-primary text-[13.5px] sm:text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(37,71,208,0.28)]"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </Link>

                <a
                  href="#roles"
                  className="w-full sm:w-auto h-10 sm:h-11 px-5 rounded-control bg-surface/90 backdrop-blur-sm border border-border-hairline text-[13.5px] sm:text-[14px] font-semibold text-ink hover:bg-surface hover:border-border-hover transition-colors inline-flex items-center justify-center"
                >
                  Explorer les rôles
                </a>
              </div>
            </div>

            {/* Widescreen Real-UI Interactive Demo Cinema Stage */}
            <div className="animate-hero-enter-delay-2 relative w-full max-w-[1060px] mt-8 sm:mt-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -top-6 h-48 rounded-full bg-primary/12 dark:bg-primary/20 blur-3xl -z-10"
              />
              <ProductDemoPlayer />
            </div>

            {/* Architectural Spec Strip */}
            <dl className="w-full max-w-[1060px] mt-7 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 border border-border-hairline rounded-card bg-surface/85 backdrop-blur-sm overflow-hidden">
              <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-r border-b lg:border-b-0 border-border-hairline">
                <dt className="text-[11px] sm:text-[11.5px] font-medium text-ink-secondary">
                  Contrôle RBAC
                </dt>
                <dd className="text-[13.5px] sm:text-[16px] font-bold text-ink mt-0.5 tabular-nums">
                  4 rôles serveur
                </dd>
              </div>
              <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b lg:border-b-0 lg:border-r border-border-hairline">
                <dt className="text-[11px] sm:text-[11.5px] font-medium text-ink-secondary">
                  Authentification
                </dt>
                <dd className="text-[13.5px] sm:text-[16px] font-bold text-ink mt-0.5">
                  scrypt + Google OAuth
                </dd>
              </div>
              <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-r border-border-hairline">
                <dt className="text-[11px] sm:text-[11.5px] font-medium text-ink-secondary">
                  Invitations
                </dt>
                <dd className="text-[13.5px] sm:text-[16px] font-bold text-ink mt-0.5">
                  Resend · Liens 7 j
                </dd>
              </div>
              <div className="px-3.5 py-3 sm:px-5 sm:py-4">
                <dt className="text-[11px] sm:text-[11.5px] font-medium text-ink-secondary">
                  Persistance
                </dt>
                <dd className="text-[13.5px] sm:text-[16px] font-bold text-ink mt-0.5">
                  Supabase PostgreSQL
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* SECTION 2 — Asymmetric Architectural Bento */}
        <section id="produit" className="bg-surface py-12 sm:py-24">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-8 flex flex-col gap-7 sm:gap-10">
            <ScrollReveal className="max-w-[620px] flex flex-col gap-2">
              <h2 className="text-[23px] sm:text-[36px] leading-[1.18] sm:leading-[1.14] font-bold tracking-[-0.025em] text-ink">
                Tout le pilotage d&apos;exploitation, pensé dans le détail.
              </h2>
              <p className="text-[13.5px] sm:text-[15px] leading-relaxed text-ink-secondary">
                Chaque écran répond à une tâche précise d&apos;administration, sans bruit visuel
                ni menus superflus.
              </p>
            </ScrollReveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
              {/* Bento 1 (Wide 7 cols): Directory & Signed Resend Invitations */}
              <ScrollReveal delayMs={40} className="lg:col-span-7">
                <article className="h-full bg-background border border-border-hairline rounded-card p-4 sm:p-7 flex flex-col justify-between gap-5 sm:gap-6 hover:border-border-hover transition-colors">
                  <div className="flex flex-col gap-2.5 sm:gap-3">
                    <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-badge bg-primary-wash text-on-primary-wash text-[12px] sm:text-[12.5px] font-semibold tracking-[-0.01em] w-fit">
                      <Users className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Annuaire &amp; onboarding</span>
                    </div>
                    <h3 className="text-[17.5px] sm:text-[20px] font-bold tracking-[-0.02em] text-ink leading-snug">
                      Invitations signées par e-mail et modération instantanée.
                    </h3>
                    <p className="text-[13px] sm:text-[14px] leading-relaxed text-ink-secondary max-w-[520px]">
                      Envoyez un lien d&apos;activation Resend valable 7 jours, approuvez les
                      inscriptions manuelles, changez un rôle ou révoquez toutes les sessions
                      actives d&apos;un compte en un clic.
                    </p>
                  </div>

                  {/* Concrete Live Directory + Onboarding Pipeline Visual (fills card naturally, zero blank void) */}
                  <div className="flex flex-col gap-3">
                    {/* Miniature Moderation & Pending Approval Preview */}
                    <div className="bg-surface border border-border-hairline rounded-[12px] overflow-hidden divide-y divide-border-hairline">
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-warning-container text-on-warning-container text-[10.5px] font-bold flex items-center justify-center shrink-0">
                            AD
                          </span>
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-ink truncate">
                              Awa Diallo
                            </p>
                            <p className="text-[11px] text-ink-secondary truncate">
                              awa.diallo@campus.fr · Inscription manuelle
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-[7px] bg-primary text-on-primary text-[11px] font-semibold shrink-0">
                          Approuver
                        </span>
                      </div>

                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-primary-wash text-on-primary-wash text-[10.5px] font-bold flex items-center justify-center shrink-0">
                            LM
                          </span>
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-ink truncate">
                              Lucas Martin
                            </p>
                            <p className="text-[11px] text-ink-secondary truncate">
                              lucas.martin@studio-m.fr · Invitation envoyée
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash text-[11px] font-semibold shrink-0">
                          Lien 7 j
                        </span>
                      </div>
                    </div>

                    {/* 3-Step Activation Pipeline */}
                    <div className="bg-surface border border-border-hairline rounded-[12px] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="flex items-center gap-2.5 p-2.5 rounded-[9px] bg-surface-subtle border border-border-hairline">
                        <span className="w-8 h-8 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                          <Mail className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-ink truncate">
                            1. Invitation
                          </p>
                          <p className="text-[11px] text-ink-secondary truncate">
                            E-mail signé 7 j
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 p-2.5 rounded-[9px] bg-surface-subtle border border-border-hairline">
                        <span className="w-8 h-8 rounded-badge bg-primary-wash text-on-primary-wash flex items-center justify-center shrink-0">
                          <KeyRound className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-ink truncate">
                            2. Activation
                          </p>
                          <p className="text-[11px] text-ink-secondary truncate">
                            Lien unique · scrypt
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 p-2.5 rounded-[9px] bg-success-container/60 border border-success/25">
                        <span className="w-8 h-8 rounded-badge bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4" strokeWidth={2.4} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-ink truncate">
                            3. Compte actif
                          </p>
                          <p className="text-[11px] text-on-success-container truncate">
                            Session sécurisée
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>

              {/* Bento 2 (5 cols): Real Interactive Calendar & Audit Preview */}
              <ScrollReveal delayMs={120} className="lg:col-span-5">
                <article className="h-full bg-background border border-border-hairline rounded-card p-4 sm:p-7 flex flex-col justify-between gap-4 sm:gap-5 hover:border-border-hover transition-colors">
                  <div className="flex flex-col gap-2.5 sm:gap-3">
                    <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-badge bg-primary-wash text-on-primary-wash text-[12px] sm:text-[12.5px] font-semibold tracking-[-0.01em] w-fit">
                      <Calendar className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Journal d&apos;activité</span>
                    </div>
                    <h3 className="text-[17.5px] sm:text-[20px] font-bold tracking-[-0.02em] text-ink leading-snug">
                      Traçabilité par jour, mois et export CSV.
                    </h3>
                    <p className="text-[13px] sm:text-[14px] leading-relaxed text-ink-secondary">
                      Cliquez sur une date pour filtrer instantanément les blocages, promotions et
                      modifications consignés, paginés 10 par 10.
                    </p>
                  </div>

                  {/* Polished Interactive Calendar Widget */}
                  <div className="bg-surface border border-border-hairline rounded-[14px] p-3 sm:p-4 shadow-xs flex flex-col gap-2.5 sm:gap-3">
                    {/* Calendar Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13.5px] font-bold tracking-[-0.01em] text-ink">
                          Décembre 2026
                        </span>
                        <span className="px-2 py-0.5 rounded-badge bg-surface-subtle border border-border-hairline text-[10.5px] font-medium text-ink-secondary">
                          10 / page · CSV
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="w-6 h-6 rounded-[6px] border border-border-hairline bg-surface-subtle text-ink-secondary flex items-center justify-center"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </span>
                        <span
                          aria-hidden="true"
                          className="w-6 h-6 rounded-[6px] border border-border-hairline bg-surface-subtle text-ink-secondary flex items-center justify-center"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>

                    {/* Weekday Header */}
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {WEEKDAYS.map((wd) => (
                        <span
                          key={wd}
                          className="text-[10.5px] font-semibold text-ink-secondary/80 py-0.5"
                        >
                          {wd}
                        </span>
                      ))}
                    </div>

                    {/* Days Grid */}
                    <div className="grid grid-cols-7 gap-1">
                      {DEC_2026_CELLS.map((cell, idx) => {
                        const isSelected = cell.inMonth && cell.day === selectedDay;
                        const dotColor =
                          cell.events?.tone === 'danger'
                            ? 'bg-danger'
                            : cell.events?.tone === 'success'
                              ? 'bg-success'
                              : 'bg-primary';
                        return (
                          <button
                            key={`${cell.day}-${idx}`}
                            type="button"
                            disabled={!cell.inMonth}
                            onClick={() => cell.inMonth && setSelectedDay(cell.day)}
                            className={`relative h-8 rounded-[8px] flex flex-col items-center justify-center text-[11.5px] font-semibold tabular-nums transition-all ${
                              !cell.inMonth
                                ? 'text-ink-secondary/35 cursor-default'
                                : isSelected
                                  ? 'bg-primary text-on-primary shadow-[0_4px_12px_rgba(37,71,208,0.32)]'
                                  : cell.events
                                    ? 'bg-surface-subtle text-ink hover:bg-primary-wash/70 hover:text-primary'
                                    : 'text-ink-secondary hover:bg-surface-subtle'
                            }`}
                          >
                            <span>{cell.day}</span>
                            {cell.events && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                                  isSelected ? 'bg-white' : dotColor
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Selected Day Activity Strip */}
                    <div
                      key={selectedDay}
                      className="animate-scene-in pt-2.5 border-t border-border-hairline flex items-center justify-between gap-2 text-[11.5px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 rounded-[5px] bg-primary-wash text-on-primary-wash font-semibold shrink-0 tabular-nums">
                          {selectedDay} déc.
                        </span>
                        <span className="text-ink font-medium truncate">
                          {selectedDayMeta?.events
                            ? selectedDayMeta.events.label
                            : 'Aucune anomalie enregistrée ce jour'}
                        </span>
                      </div>
                      {selectedDayMeta?.events && (
                        <span className="text-[10.5px] font-semibold text-ink-secondary shrink-0 tabular-nums">
                          {selectedDayMeta.events.count} évts
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              </ScrollReveal>

              {/* Bento 3 (Full 12 cols): Concrete Visual Comparison of Isolated Member Portal vs Back-Office */}
              <ScrollReveal delayMs={160} className="lg:col-span-12">
                <article className="bg-background border border-border-hairline rounded-card p-4 sm:p-8 flex flex-col gap-5 sm:gap-6 hover:border-border-hover transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="max-w-[580px] flex flex-col gap-2.5">
                      <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-badge bg-primary-wash text-on-primary-wash text-[12px] sm:text-[12.5px] font-semibold tracking-[-0.01em] w-fit">
                        <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                        <span>Cloisonnement des espaces</span>
                      </div>
                      <h3 className="text-[18.5px] sm:text-[24px] font-bold tracking-[-0.02em] text-ink leading-snug">
                        Vos clients d&apos;un côté, votre équipe de l&apos;autre.
                      </h3>
                      <p className="text-[13px] sm:text-[14px] leading-relaxed text-ink-secondary">
                        Une seule page de connexion, mais deux environnements totalement étanches.
                        Un membre inscrit ne peut jamais voir les autres utilisateurs ni accéder aux
                        routes d&apos;administration.
                      </p>
                    </div>

                    {/* Interactive Focus Pill */}
                    <div
                      role="tablist"
                      aria-label="Comparer les deux espaces"
                      className="inline-flex items-center p-1 rounded-control bg-surface border border-border-hairline w-fit shrink-0"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={highlightedSpace === 'member'}
                        onClick={() => setHighlightedSpace('member')}
                        className={`h-8 px-3 rounded-[6px] text-[12.5px] font-semibold transition-all ${
                          highlightedSpace === 'member'
                            ? 'bg-primary text-on-primary shadow-xs'
                            : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        Vue Membre
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={highlightedSpace === 'admin'}
                        onClick={() => setHighlightedSpace('admin')}
                        className={`h-8 px-3 rounded-[6px] text-[12.5px] font-semibold transition-all ${
                          highlightedSpace === 'admin'
                            ? 'bg-primary text-on-primary shadow-xs'
                            : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        Vue Équipe
                      </button>
                    </div>
                  </div>

                  {/* Two Concrete Mini-App Windows Side by Side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Window 1: Member Portal */}
                    <div
                      onClick={() => setHighlightedSpace('member')}
                      className={`cursor-pointer rounded-[14px] border bg-surface overflow-hidden transition-all duration-200 ${
                        highlightedSpace === 'member'
                          ? 'border-primary ring-2 ring-primary/15 shadow-elevated'
                          : 'border-border-hairline opacity-90 hover:opacity-100'
                      }`}
                    >
                      {/* Mini Window Chrome */}
                      <div className="px-4 py-2.5 bg-surface-subtle border-b border-border-hairline flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-surface-muted text-ink text-[10px] font-bold flex items-center justify-center shrink-0">
                            SB
                          </span>
                          <div className="min-w-0">
                            <p className="text-[12px] font-bold text-ink truncate">
                              Sarah Benali · Utilisateur
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-badge bg-surface border border-border-hairline font-mono text-[10.5px] text-ink-secondary shrink-0">
                          /espace-membre
                        </span>
                      </div>

                      {/* Mini App Body */}
                      <div className="p-4 flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-2.5 rounded-[9px] bg-surface-subtle border border-border-hairline flex items-center gap-2">
                            <User className="w-3.5 h-3.5 text-primary shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[11.5px] font-semibold text-ink truncate">
                                Mon profil
                              </p>
                              <p className="text-[10px] text-ink-secondary truncate">
                                Informations &amp; e-mail
                              </p>
                            </div>
                          </div>
                          <div className="p-2.5 rounded-[9px] bg-surface-subtle border border-border-hairline flex items-center gap-2">
                            <CreditCard className="w-3.5 h-3.5 text-primary shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[11.5px] font-semibold text-ink truncate">
                                Forfait Pro
                              </p>
                              <p className="text-[10px] text-ink-secondary truncate">
                                Abonnement actif
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="px-3 py-2 rounded-[9px] bg-danger-container/60 border border-danger/20 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ShieldAlert className="w-3.5 h-3.5 text-on-danger-container shrink-0" />
                            <span className="text-[11.5px] font-semibold text-on-danger-container truncate">
                              Accès au back-office et aux autres comptes bloqué
                            </span>
                          </div>
                          <span className="font-mono text-[10px] font-bold text-on-danger-container shrink-0">
                            403
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Window 2: Back-Office */}
                    <div
                      onClick={() => setHighlightedSpace('admin')}
                      className={`cursor-pointer rounded-[14px] border bg-surface overflow-hidden transition-all duration-200 ${
                        highlightedSpace === 'admin'
                          ? 'border-primary ring-2 ring-primary/15 shadow-elevated'
                          : 'border-border-hairline opacity-90 hover:opacity-100'
                      }`}
                    >
                      {/* Mini Window Chrome */}
                      <div className="px-4 py-2.5 bg-surface-subtle border-b border-border-hairline flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-primary text-on-primary text-[10px] font-bold flex items-center justify-center shrink-0">
                            KM
                          </span>
                          <div className="min-w-0">
                            <p className="text-[12px] font-bold text-ink truncate">
                              Konrad Mdg · Équipe autorisée
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash font-mono text-[10.5px] font-semibold shrink-0">
                          /dashboard
                        </span>
                      </div>

                      {/* Mini App Body */}
                      <div className="p-4 flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-2.5 rounded-[9px] bg-surface-subtle border border-border-hairline flex items-center gap-2">
                            <LayoutGrid className="w-3.5 h-3.5 text-primary shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[11.5px] font-semibold text-ink truncate">
                                Pilotage &amp; KPI
                              </p>
                              <p className="text-[10px] text-ink-secondary truncate">
                                1 248 comptes actifs
                              </p>
                            </div>
                          </div>
                          <div className="p-2.5 rounded-[9px] bg-surface-subtle border border-border-hairline flex items-center gap-2">
                            <Activity className="w-3.5 h-3.5 text-primary shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[11.5px] font-semibold text-ink truncate">
                                Modération &amp; Audit
                              </p>
                              <p className="text-[10px] text-ink-secondary truncate">
                                Rôles, blocage, logs
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="px-3 py-2 rounded-[9px] bg-success-container/60 border border-success/25 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ShieldCheck className="w-3.5 h-3.5 text-on-success-container shrink-0" />
                            <span className="text-[11.5px] font-semibold text-on-success-container truncate">
                              Permissions vérifiées sur chaque route API
                            </span>
                          </div>
                          <span className="font-mono text-[10px] font-bold text-on-success-container shrink-0">
                            RBAC
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* SECTION 3 — Deep Cobalt Animated Notebook-Grid RBAC Section */}
        <section
          id="roles"
          className="cobalt-grid-bg text-white py-12 sm:py-24 border-y border-white/10"
        >
          <div className="max-w-[1160px] mx-auto px-4 sm:px-8 flex flex-col gap-7 sm:gap-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
              <div className="max-w-[600px] flex flex-col gap-2">
                <span className="font-mono text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.06em] text-[#A5B8FF]">
                  Contrôle d&apos;accès serveur (RBAC)
                </span>
                <h2 className="text-[23px] sm:text-[36px] leading-[1.18] sm:leading-[1.14] font-bold tracking-[-0.025em] text-white">
                  Des permissions réellement appliquées côté API et interface.
                </h2>
              </div>

              {/* Interactive Role Selector Tabs — balanced 2x2 grid on mobile, inline row on sm+ */}
              <div
                role="tablist"
                aria-label="Inspecter les permissions par rôle"
                className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2"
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
                      className={`h-9 sm:h-10 px-3 sm:px-4 rounded-control text-[12.5px] sm:text-[13px] font-semibold transition-all duration-200 ${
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
              className="animate-scene-in bg-[#0B1742]/75 backdrop-blur-md border border-white/15 rounded-[16px] p-4 sm:p-7 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start"
            >
              <div className="lg:col-span-5 flex flex-col gap-2.5 sm:gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-badge bg-white/10 border border-white/15 text-[#C7D4FA] font-mono text-[11px] sm:text-[12px] font-semibold">
                    <UserCheck className="w-3.5 h-3.5 text-[#7DA2FF]" />
                    <span>{roleData.destination}</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-badge bg-white/[0.07] border border-white/10 text-[#A5B8FF] font-mono text-[11px] sm:text-[11.5px] font-semibold tabular-nums">
                    {activePermsCount}/6 droits
                  </span>
                </div>

                <h3 className="text-[19px] sm:text-[22px] font-bold tracking-[-0.02em] text-white">
                  Rôle {roleData.label}
                </h3>
                <p className="text-[13px] sm:text-[14px] leading-relaxed text-[#C7D4FA]">
                  {roleData.summary}
                </p>
                <div className="pt-1 sm:pt-2">
                  <Link
                    href={primaryHref}
                    className="inline-flex items-center gap-1.5 text-[13px] sm:text-[13.5px] font-semibold text-white hover:text-[#C7D4FA] underline underline-offset-4 transition-colors"
                  >
                    <span>Tester votre accès maintenant</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                {Object.entries(roleData.perms).map(([label, allowed]) => (
                  <div
                    key={label}
                    className={`px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-[10px] border flex items-center justify-between gap-3 transition-colors duration-200 ${
                      allowed
                        ? 'bg-white/[0.08] border-white/15 text-white'
                        : 'bg-white/[0.03] border-white/[0.08] text-[#9FB0E0]'
                    }`}
                  >
                    <span className="text-[12.5px] sm:text-[13px] font-semibold">{label}</span>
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

        {/* SECTION 4 — Architectural Engineering Specification Ledger with Choreographed Scroll Reveal */}
        <section id="securite" className="notebook-grid-bg py-12 sm:py-24">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-8 flex flex-col gap-7 sm:gap-10">
            <ScrollReveal className="max-w-[640px] flex flex-col gap-2">
              <h2 className="text-[23px] sm:text-[36px] leading-[1.18] sm:leading-[1.14] font-bold tracking-[-0.025em] text-ink">
                Construit pour résister aux conditions réelles de production.
              </h2>
              <p className="text-[13.5px] sm:text-[15px] leading-relaxed text-ink-secondary">
                Sécurité vérifiée côté serveur sur chaque route API, de l&apos;authentification
                jusqu&apos;à la base PostgreSQL.
              </p>
            </ScrollReveal>

            <div className="bg-surface/90 backdrop-blur-sm border border-border-hairline rounded-[16px] grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-border-hairline overflow-hidden shadow-card">
              {SECURITY_SPECS.map((item, idx) => {
                const Icon = item.icon;
                const cellBorders =
                  idx === 0
                    ? 'md:border-b md:border-r border-border-hairline'
                    : idx === 1
                      ? 'md:border-b border-border-hairline'
                      : idx === 2
                        ? 'md:border-r border-border-hairline'
                        : '';
                return (
                  <div key={item.index} className={cellBorders}>
                    <ScrollReveal
                      delayMs={idx * 110}
                      className="h-full p-4 sm:p-7 flex items-start gap-3 sm:gap-4 hover:bg-surface-subtle/60 transition-colors"
                    >
                      <span className="font-mono text-[11px] sm:text-[12px] font-bold text-primary bg-primary-wash px-2 py-0.5 sm:py-1 rounded-badge shrink-0">
                        {item.index}
                      </span>
                      <div className="flex flex-col gap-1 sm:gap-1.5">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-primary shrink-0" strokeWidth={1.9} />
                          <h3 className="text-[14.5px] sm:text-[16px] font-bold text-ink">
                            {item.title}
                          </h3>
                        </div>
                        <p className="text-[12.5px] sm:text-[13.5px] leading-relaxed text-ink-secondary">
                          {item.content}
                        </p>
                      </div>
                    </ScrollReveal>
                  </div>
                );
              })}
            </div>

            {/* Closing CTA Card */}
            <ScrollReveal delayMs={140} className="mt-2 sm:mt-4">
              <div className="cobalt-grid-bg text-white rounded-[16px] p-5 sm:p-10 border border-white/15 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
                <div className="max-w-[560px] flex flex-col gap-2">
                  <h2 className="text-[21px] sm:text-[30px] leading-tight font-bold tracking-[-0.025em] text-white">
                    Prêt à explorer PulseAdmin en conditions réelles ?
                  </h2>
                  <p className="text-[13.5px] sm:text-[14.5px] text-[#C7D4FA] leading-relaxed">
                    Créez un compte membre en quelques secondes ou connectez-vous avec votre accès
                    administrateur.
                  </p>
                </div>

                <Link
                  href={primaryHref}
                  className="w-full sm:w-auto h-10 sm:h-11 px-5 sm:px-6 rounded-control bg-white text-[#142561] text-[13.5px] sm:text-[14px] font-semibold hover:bg-[#EEF2FF] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.22)]"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </Link>
              </div>
            </ScrollReveal>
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
