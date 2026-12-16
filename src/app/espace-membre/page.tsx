'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  KeyRound,
  LogOut,
  Mail,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { openCookieSettings } from '@/components/layout/CookieConsent';
import { MemberSpaceSkeleton } from '@/components/ui/PageSkeletons';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function EspaceMembrePage() {
  const router = useRouter();
  const {
    hydrated,
    isAuthenticated,
    hasBackofficeAccess,
    admin,
    memberProfile,
    settings,
    logout,
    requestAdminPasswordReset,
  } = usePulseAdmin();

  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLink, setResetLink] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace('/connexion');
    }
  }, [hydrated, isAuthenticated, router]);

  if (!hydrated || !isAuthenticated) {
    return <MemberSpaceSkeleton />;
  }

  const handleLogout = async () => {
    await logout();
    router.push('/connexion');
  };

  const handleResetPassword = async () => {
    setResetLoading(true);
    setResetError('');
    setResetMessage('');
    setResetLink(null);
    const res = await requestAdminPasswordReset(admin.email);
    setResetLoading(false);
    if (!res.ok) {
      setResetError(res.error || "Impossible d'envoyer le lien de réinitialisation.");
      return;
    }
    if (res.emailResult?.delivered) {
      setResetMessage(`Un e-mail de réinitialisation a été envoyé à ${admin.email}.`);
    } else {
      setResetMessage(
        res.emailResult?.warning ||
          `Lien de réinitialisation généré pour ${admin.email} (valable 30 min).`
      );
      if (res.resetUrl) setResetLink(res.resetUrl);
    }
  };

  const events = memberProfile?.recentEvents ?? [];

  return (
    <div className="min-h-dvh bg-background text-ink flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-surface border-b border-border-hairline pt-[env(safe-area-inset-top)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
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
            <div className="flex flex-col">
              <span className="text-[15px] font-bold tracking-[-0.015em] text-ink leading-tight">
                {settings.productName}
              </span>
              <span className="text-[11px] font-medium text-ink-secondary leading-tight">
                Espace membre
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {hasBackofficeAccess && (
              <Link
                href="/dashboard"
                className="h-9 px-3.5 rounded-control bg-primary text-on-primary text-[13px] font-semibold hover:bg-primary-hover transition-colors inline-flex items-center gap-1.5"
              >
                <span>Back-office</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 rounded-control bg-surface border border-border-hairline text-[13px] font-semibold text-ink hover:bg-surface-subtle transition-colors inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 text-ink-secondary" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] flex flex-col gap-5">
        {/* Profile Header Card */}
        <section className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-full bg-primary-wash text-primary font-bold text-[18px] flex items-center justify-center shrink-0">
              {admin.initials}
            </div>
            <div className="min-w-0">
              <h1 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] text-ink truncate">
                Bonjour, {admin.name}
              </h1>
              <p className="text-[13px] text-ink-secondary truncate">{admin.email}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-badge bg-success-container text-on-success-container text-[12px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" />
                  {memberProfile?.status || 'Actif'}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-badge bg-surface-subtle border border-border-hairline text-[12px] font-semibold text-ink">
                  {admin.role}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-badge bg-primary-wash text-primary text-[12px] font-semibold">
                  Forfait {memberProfile?.plan || 'Free'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Access Notice */}
        {!hasBackofficeAccess && (
          <section className="bg-surface border border-border-hairline rounded-card p-4 sm:p-5 flex items-start gap-3.5">
            <span className="w-9 h-9 rounded-badge bg-primary-wash text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Shield className="w-4 h-4" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-[14px] font-bold text-ink">
                Accès membre standard
              </h2>
              <p className="text-[13px] text-ink-secondary leading-relaxed">
                Votre compte dispose du rôle <strong>{admin.role}</strong>. Les écrans de gestion
                (utilisateurs, rôles, journal d&apos;activité et paramètres) sont protégés et
                réservés aux rôles <strong>Support</strong>, <strong>Admin</strong> et{' '}
                <strong>Super admin</strong>. Si un administrateur met à jour votre rôle, le bouton
                d&apos;accès au back-office apparaîtra automatiquement ici.
              </p>
            </div>
          </section>
        )}

        {/* Info Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-surface border border-border-hairline rounded-card p-4 flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-secondary">
              <User className="w-3.5 h-3.5" />
              Rôle attribué
            </span>
            <span className="text-[18px] font-bold text-ink">{admin.role}</span>
            <span className="text-[12px] text-ink-secondary">Géré par l&apos;équipe admin</span>
          </div>

          <div className="bg-surface border border-border-hairline rounded-card p-4 flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-secondary">
              <CreditCard className="w-3.5 h-3.5" />
              Plan actif
            </span>
            <span className="text-[18px] font-bold text-ink">{memberProfile?.plan || 'Free'}</span>
            <span className="text-[12px] text-ink-secondary">
              {memberProfile?.sessionsMonth ?? 1} session(s) ce mois
            </span>
          </div>

          <div className="bg-surface border border-border-hairline rounded-card p-4 flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-secondary">
              <Calendar className="w-3.5 h-3.5" />
              Inscription
            </span>
            <span className="text-[18px] font-bold text-ink tabular-nums">
              {memberProfile?.registeredAt || "Aujourd'hui"}
            </span>
            <span className="text-[12px] text-ink-secondary">
              Dernière activité : {memberProfile?.lastActive || "à l'instant"}
            </span>
          </div>
        </section>

        {/* Security Card */}
        <section className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
            <div>
              <h2 className="text-[15px] font-bold text-ink">Sécurité du compte</h2>
              <p className="text-[13px] text-ink-secondary">
                Modifiez ou créez un mot de passe sécurisé par lien e-mail temporaire.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-[13px] text-ink-secondary">
              <Mail className="w-4 h-4" />
              <span>{admin.email}</span>
            </div>
            <button
              type="button"
              onClick={handleResetPassword}
              disabled={resetLoading}
              className="h-9 px-3.5 rounded-control bg-surface border border-border-strong text-[13px] font-semibold text-ink hover:bg-surface-subtle transition-colors inline-flex items-center gap-2 disabled:opacity-60"
            >
              <KeyRound className="w-3.5 h-3.5 text-primary" />
              <span>
                {resetLoading ? 'Envoi en cours…' : 'Réinitialiser mon mot de passe'}
              </span>
            </button>
          </div>

          {resetError && (
            <p className="text-[13px] font-medium text-danger bg-danger-container px-3 py-2 rounded-control">
              {resetError}
            </p>
          )}
          {resetMessage && (
            <div className="text-[13px] font-medium text-on-primary-wash bg-primary-wash px-3 py-2.5 rounded-control flex flex-col gap-1.5">
              <span>{resetMessage}</span>
              {resetLink && (
                <a
                  href={resetLink}
                  className="text-[12px] font-bold text-primary underline w-fit"
                >
                  Ouvrir le lien de réinitialisation →
                </a>
              )}
            </div>
          )}
        </section>

        {/* Own Activity */}
        <section className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-bold text-ink">Activité récente de votre compte</h2>
          {events.length === 0 ? (
            <p className="text-[13px] text-ink-secondary">
              Votre compte est actif et synchronisé avec {settings.productName}.
            </p>
          ) : (
            <ul className="divide-y divide-border-hairline">
              {events.slice(0, 6).map((evt, idx) => (
                <li key={`${evt.title}-${idx}`} className="py-3 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">{evt.title}</p>
                    <p className="text-[12px] text-ink-secondary">{evt.detail}</p>
                  </div>
                  <span className="text-[12px] text-ink-secondary tabular-nums shrink-0">
                    {evt.time}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        {/* Legal & Cookie Footer */}
        <footer className="pt-2 flex flex-wrap items-center justify-between gap-3 text-[12px] text-ink-secondary">
          <span>© 2026 PulseAdmin</span>
          <div className="flex items-center gap-3">
            <Link href="/confidentialite" className="hover:text-ink hover:underline">
              Confidentialité
            </Link>
            <span>·</span>
            <Link href="/cgu" className="hover:text-ink hover:underline">
              CGU
            </Link>
            <span>·</span>
            <button
              type="button"
              onClick={openCookieSettings}
              className="hover:text-ink hover:underline"
            >
              Cookies
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
