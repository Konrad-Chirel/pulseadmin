'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Cookie, Database, Lock, Mail, ShieldCheck } from 'lucide-react';
import { openCookieSettings } from '@/components/layout/CookieConsent';

export default function ConfidentialitePage() {
  return (
    <div className="min-h-dvh bg-background text-ink flex flex-col">
      <header className="sticky top-0 z-20 bg-surface border-b border-border-hairline pt-[env(safe-area-inset-top)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/connexion" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-badge bg-primary flex items-center justify-center shrink-0">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </span>
            <span className="text-[15px] font-bold tracking-[-0.015em] text-ink">PulseAdmin</span>
          </Link>

          <Link
            href="/connexion"
            className="h-9 px-3.5 rounded-control bg-surface border border-border-hairline text-[13px] font-semibold text-ink hover:bg-surface-subtle transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-[calc(3rem+env(safe-area-inset-bottom))] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-badge bg-primary-wash text-primary text-[12px] font-semibold w-fit">
            <ShieldCheck className="w-3.5 h-3.5" />
            Conformité RGPD
          </span>
          <h1 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-ink">
            Politique de confidentialité
          </h1>
          <p className="text-[13px] text-ink-secondary">
            Dernière mise à jour : 15 décembre 2026 · Plateforme PulseAdmin
          </p>
        </div>

        <div className="bg-surface border border-border-hairline rounded-card p-5 sm:p-7 shadow-card flex flex-col gap-6 text-[14px] leading-relaxed text-ink-secondary">
          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              1. Données collectées
            </h2>
            <p>
              Lors de la création de compte, de la connexion via e-mail ou Google OAuth, et de
              l&apos;utilisation du back-office, PulseAdmin traite uniquement les données nécessaires
              au service : nom complet, adresse e-mail, rôle attribué, statut du compte, empreinte
              chiffrée du mot de passe (<code className="font-mono text-[12px]">scrypt</code> avec
              sel unique) et journaux d&apos;actions administratives.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary" />
              2. Sécurité, hébergement &amp; sous-traitants
            </h2>
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              <li>
                <strong>Hébergement applicatif</strong> : Vercel (TLS/HSTS, en-têtes CSP stricts).
              </li>
              <li>
                <strong>Base de données</strong> : Supabase PostgreSQL (région Union Européenne{' '}
                <code className="font-mono text-[12px]">eu-west-1</code>) avec Row Level Security
                (RLS) activé et stockage des mots de passe dans un schéma privé isolé.
              </li>
              <li>
                <strong>E-mails transactionnels</strong> : Resend (invitations, liens magiques et
                réinitialisations à usage unique).
              </li>
              <li>
                <strong>Authentification tierce</strong> : Google OAuth 2.0 (uniquement si vous
                choisissez « Continuer avec Google », scopes minimaux{' '}
                <code className="font-mono text-[12px]">openid email profile</code>).
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <Cookie className="w-4 h-4 text-primary" />
              3. Cookies et mesure d&apos;audience
            </h2>
            <p>
              PulseAdmin dépose un cookie technique strictement nécessaire à votre session (
              <code className="font-mono text-[12px]">pulseadmin_session</code>, signé HMAC-SHA256,
              attributs <code className="font-mono text-[12px]">HttpOnly</code>,{' '}
              <code className="font-mono text-[12px]">SameSite=Lax</code> et{' '}
              <code className="font-mono text-[12px]">Secure</code>). Aucun cookie publicitaire ou
              traceur tiers n&apos;est utilisé. La mesure d&apos;audience anonyme (Vercel Analytics)
              n&apos;est chargée qu&apos;après votre consentement explicite.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={openCookieSettings}
                className="h-9 px-3.5 rounded-control bg-surface-subtle hover:bg-surface-muted border border-border-hairline text-[13px] font-semibold text-ink transition-colors inline-flex items-center gap-2"
              >
                <Cookie className="w-3.5 h-3.5 text-primary" />
                <span>Modifier mes préférences cookies</span>
              </button>
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" />
              4. Vos droits RGPD &amp; contact
            </h2>
            <p>
              Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de rectification, de
              portabilité et de suppression de vos données personnelles. Pour exercer vos droits,
              contactez l&apos;administrateur de la plateforme à{' '}
              <a
                href="mailto:mdgkonrad@gmail.com"
                className="font-semibold text-primary hover:underline"
              >
                mdgkonrad@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-ink-secondary">
          <span>© 2026 PulseAdmin · Projet Portfolio</span>
          <div className="flex items-center gap-4">
            <Link href="/cgu" className="hover:text-ink hover:underline">
              Conditions générales (CGU)
            </Link>
            <Link href="/connexion" className="hover:text-ink hover:underline">
              Connexion
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
