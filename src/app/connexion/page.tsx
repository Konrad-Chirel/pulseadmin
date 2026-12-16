'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Wand2 } from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { openCookieSettings } from '@/components/layout/CookieConsent';
import { AuthCardSkeleton } from '@/components/ui/PageSkeletons';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_disabled: 'La connexion Google OAuth est désactivée dans les paramètres de la plateforme.',
  google_not_configured:
    "Google OAuth est prêt côté serveur mais nécessite GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans les variables d'environnement.",
  google_cancelled: 'Connexion Google annulée.',
  google_state_invalid: 'Session OAuth expirée ou invalide. Veuillez réessayer.',
  google_token_error: "Impossible d'échanger le jeton avec Google. Vérifiez votre configuration OAuth.",
  google_profile_error: 'Impossible de récupérer le profil Google.',
  google_email_unverified: "Votre adresse e-mail Google n'est pas vérifiée.",
  google_identity_mismatch:
    "L'identité Google ne correspond pas au compte précédemment lié à cette adresse.",
  magic_invalid: 'Ce lien magique est expiré ou invalide.',
  magic_disabled: 'La connexion par lien magique est désactivée.',
  magic_used: 'Ce lien magique a déjà été utilisé. Demandez-en un nouveau.',
  account_suspended: 'Ce compte est suspendu. Contactez un Super administrateur.',
  account_pending: 'Votre compte est en attente de validation par un administrateur.',
  invite_only:
    "Les inscriptions sont uniquement sur invitation. Demandez une invitation à un administrateur.",
  domain_restricted: "Votre domaine e-mail n'est pas autorisé sur cet espace.",
  google_failed: 'Erreur lors de la connexion avec Google. Veuillez réessayer.',
};

const OAUTH_INFO_MESSAGES: Record<string, string> = {
  pending_approval:
    'Compte Google créé ! Un administrateur doit valider votre accès avant votre première connexion.',
};

function ConnexionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, register, requestAdminPasswordReset, settings, googleOAuthConfigured } =
    usePulseAdmin();

  const [mode, setMode] = useState<'password' | 'register' | 'forgot' | 'magic'>('password');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [directActionUrl, setDirectActionUrl] = useState<string | null>(null);

  useEffect(() => {
    const errCode = searchParams.get('error');
    const infoCode = searchParams.get('info');
    if (errCode) {
      setError(OAUTH_ERROR_MESSAGES[errCode] || 'Erreur de connexion.');
      setInfoMsg('');
    } else if (infoCode) {
      setInfoMsg(OAUTH_INFO_MESSAGES[infoCode] || '');
      setError('');
    }
  }, [searchParams]);

  const switchMode = (nextMode: 'password' | 'register' | 'forgot' | 'magic') => {
    setMode(nextMode);
    setError('');
    setInfoMsg('');
    setDirectActionUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoMsg('');
    setDirectActionUrl(null);
    setError('');

    // Silent anti-spam honeypot trap for automated bots
    if (honeypot.trim().length > 0) {
      setError('Requête bloquée par la protection anti-spam.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Adresse e-mail invalide.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      const res = await requestAdminPasswordReset(email);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || "Impossible d'envoyer le lien.");
        return;
      }
      setInfoMsg(
        res.emailResult?.delivered
          ? `Si un compte actif existe pour ${email.trim()}, un e-mail de réinitialisation a été envoyé.`
          : res.emailResult?.warning ||
              'Si un compte actif correspond à cette adresse, un lien de réinitialisation a été envoyé.'
      );
      return;
    }

    if (mode === 'magic') {
      setSubmitting(true);
      const res = await login(email, { remember, method: 'magic' });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || "Impossible d'envoyer le lien magique.");
        return;
      }
      setInfoMsg(
        res.emailResult?.delivered
          ? `Si un compte actif existe pour ${email.trim()}, un lien magique a été envoyé par e-mail (usage unique, 15 min).`
          : res.emailResult?.warning ||
              'Si un compte actif correspond à cette adresse, un lien magique a été envoyé.'
      );
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Veuillez saisir votre nom complet (au moins 2 caractères).');
        return;
      }
      const strong = settings.security.enforceStrongPassword;
      const minLen = strong ? 8 : 6;
      if (password.length < minLen) {
        setError(`Le mot de passe doit contenir au moins ${minLen} caractères.`);
        return;
      }
      if (strong && (!/[A-Za-zÀ-ÿ]/.test(password) || !/[\d\W_]/.test(password))) {
        setError('Mot de passe trop faible : incluez au moins une lettre et un chiffre ou symbole.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Les deux mots de passe ne correspondent pas.');
        return;
      }

      setSubmitting(true);
      const res = await register({ name, email, password, remember });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || "Impossible de créer le compte.");
        return;
      }
      if (res.pendingApproval) {
        setInfoMsg(
          res.message ||
            'Compte créé ! Un administrateur doit valider votre accès avant votre première connexion.'
        );
        setPassword('');
        setConfirmPassword('');
        return;
      }
      router.push(res.hasBackofficeAccess ? '/dashboard' : '/espace-membre');
      return;
    }

    if (!password) {
      setError('Veuillez saisir votre mot de passe.');
      return;
    }

    setSubmitting(true);
    const res = await login(email, { password, remember, method: 'password' });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Identifiants invalides.');
      return;
    }
    router.push(res.hasBackofficeAccess ? '/dashboard' : '/espace-membre');
  };

  const handleGoogle = () => {
    setError('');
    setInfoMsg('');
    if (!googleOAuthConfigured) {
      setError(OAUTH_ERROR_MESSAGES.google_not_configured);
      return;
    }
    setSubmitting(true);
    window.location.href = `/api/auth/google?remember=${remember ? '1' : '0'}`;
  };

  const isAuthTab = mode === 'password' || mode === 'register';
  const registrationClosed = mode === 'register' && settings.accessMode === 'invite';

  return (
    <div className="min-h-dvh flex flex-col lg:grid lg:grid-cols-2 bg-background text-ink">
      {/* LEFT 50% (desktop) / Compact Brand Banner (mobile so login form sits immediately above the fold) */}
      <aside className="cobalt-grid-bg text-on-primary px-5 py-6 pt-[calc(1.5rem+env(safe-area-inset-top))] md:p-10 lg:p-12 flex flex-col justify-between gap-4 lg:gap-10">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-badge bg-primary border border-white/20 flex items-center justify-center shrink-0">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </span>
          <span className="text-[17px] font-bold tracking-[-0.015em] text-on-primary">
            PulseAdmin
          </span>
        </div>

        <div className="max-w-[460px] flex flex-col gap-3 lg:gap-7 lg:my-auto">
          <div className="flex flex-col gap-1.5 lg:gap-3">
            <h1 className="text-[22px] sm:text-[28px] lg:text-[38px] leading-[1.18] lg:leading-[1.14] font-bold tracking-[-0.025em] text-on-primary">
              Pilotez votre SaaS en toute clarté.
            </h1>
            <p className="text-[13px] sm:text-[14px] lg:text-[15px] text-[#C7D4FA] leading-relaxed">
              Un back-office unique pour vos utilisateurs, rôles et journaux d&apos;activité.
            </p>
          </div>

          <ul className="hidden lg:flex flex-col gap-3.5">
            {[
              'Gestion des comptes et blocage en 1 clic',
              'Rôles et permissions transparents',
              "Journal d'activité lisible en temps réel",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-on-primary" strokeWidth={2} />
                </span>
                <span className="text-[14px] font-medium text-on-primary">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Floating flat white product preview mini-card (desktop) */}
        <div className="hidden lg:flex max-w-[380px] bg-surface text-ink rounded-xl px-4 py-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.28)] items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              Utilisateurs actifs
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[22px] leading-tight font-bold text-ink tabular-nums">
                1 248
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-success-container text-on-success-container font-mono text-[12px] font-medium tabular-nums">
                +6,8 %
              </span>
            </div>
          </div>

          <svg className="w-24 h-10 shrink-0" viewBox="0 0 96 40" fill="none" aria-hidden="true">
            <polyline
              points="4,32 20,28 34,30 48,20 64,22 78,12 92,8"
              stroke="#2547D0"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="92" cy="8" r="3" fill="#2547D0" />
          </svg>
        </div>
      </aside>

      {/* RIGHT 50%: Warm paper #F6F5F1 (or Midnight Slate in dark mode) + centered auth card */}
      <main className="relative flex-1 bg-background px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:p-10 flex flex-col items-center justify-center gap-5">
        <div className="w-full max-w-[430px] flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-secondary hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour à l&apos;accueil</span>
          </Link>
          <ThemeToggle />
        </div>
        <div className="w-full max-w-[430px] bg-surface border border-border-hairline rounded-card p-5 sm:p-6 md:p-8 shadow-card flex flex-col gap-5">
          {isAuthTab && (
            <div
              role="tablist"
              aria-label="Mode d'authentification"
              className="grid grid-cols-2 p-1 rounded-control bg-surface-subtle border border-border-hairline"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'password'}
                onClick={() => switchMode('password')}
                className={`h-9 rounded-[7px] text-[13px] font-semibold transition-all ${
                  mode === 'password'
                    ? 'bg-surface text-ink shadow-xs border border-border-hairline/80'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`h-9 rounded-[7px] text-[13px] font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-surface text-ink shadow-xs border border-border-hairline/80'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Créer un compte
              </button>
            </div>
          )}

          <div className="flex flex-col gap-1">
            {!isAuthTab && (
              <button
                type="button"
                onClick={() => switchMode('password')}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-secondary hover:text-ink w-fit mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Retour à la connexion</span>
              </button>
            )}
            <h2 className="text-[22px] sm:text-[24px] leading-[1.25] font-bold tracking-[-0.015em] text-ink">
              {mode === 'forgot'
                ? 'Mot de passe oublié'
                : mode === 'magic'
                  ? 'Connexion par lien magique'
                  : mode === 'register'
                    ? 'Créer votre compte'
                    : 'Connexion'}
            </h2>
            <p className="text-[13px] text-ink-secondary">
              {mode === 'forgot'
                ? 'Saisissez votre adresse e-mail pour recevoir un lien sécurisé.'
                : mode === 'magic'
                  ? `Connexion sans mot de passe à l'espace ${settings.productName}.`
                  : mode === 'register'
                    ? settings.accessMode === 'manual'
                      ? `Inscription à ${settings.productName} (validation administrateur requise).`
                      : `Rejoignez l'espace ${settings.productName} en quelques secondes.`
                    : `Accédez à votre espace ${settings.productName}.`}
            </p>
          </div>

          {isAuthTab && settings.authMethods.googleOAuth && !registrationClosed && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={submitting}
                className="w-full h-[42px] px-4 rounded-control bg-surface border border-border-strong text-[13px] font-semibold text-ink hover:bg-surface-subtle transition-colors flex items-center justify-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>
                  {mode === 'register' ? "S'inscrire avec Google" : 'Continuer avec Google'}
                </span>
              </button>

              <div className="relative flex items-center">
                <div className="flex-1 border-t border-border-hairline" />
                <span className="px-3 text-[12px] font-medium text-ink-secondary">ou par e-mail</span>
                <div className="flex-1 border-t border-border-hairline" />
              </div>
            </>
          )}

          {registrationClosed ? (
            <div className="rounded-control bg-surface-subtle border border-border-hairline p-4 flex flex-col gap-2">
              <p className="text-[13px] font-semibold text-ink">
                Inscriptions sur invitation uniquement
              </p>
              <p className="text-[13px] text-ink-secondary leading-relaxed">
                L&apos;administrateur a restreint la création de compte. Utilisez le lien reçu par
                e-mail d&apos;invitation ou connectez-vous avec un compte existant.
              </p>
              <button
                type="button"
                onClick={() => switchMode('password')}
                className="mt-1 text-[13px] font-semibold text-primary hover:underline w-fit"
              >
                Revenir à la connexion →
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
              {/* Invisible anti-spam honeypot field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="company-website">Site web</label>
                <input
                  id="company-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>
              {mode === 'register' && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="register-name" className="text-[12px] font-semibold text-ink">
                    Nom complet
                  </label>
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Ex. : Camille Laurent"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError('');
                    }}
                    required
                    className="w-full h-[42px] px-3 rounded-control bg-surface border border-border-hairline text-[14px] text-ink placeholder:text-ink-secondary/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-email" className="text-[12px] font-semibold text-ink">
                  Adresse e-mail
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="vous@entreprise.fr"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  required
                  className={`w-full h-[42px] px-3 rounded-control bg-surface border text-[14px] text-ink placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 transition-colors ${
                    error.toLowerCase().includes('e-mail')
                      ? 'border-danger focus:border-danger focus:ring-danger/20'
                      : 'border-border-hairline focus:border-primary focus:ring-primary/20'
                  }`}
                />
              </div>

              {(mode === 'password' || mode === 'register') && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-password" className="text-[12px] font-semibold text-ink">
                    Mot de passe
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      placeholder={
                        mode === 'register'
                          ? settings.security.enforceStrongPassword
                            ? '8 caractères min. (lettre + chiffre)'
                            : '6 caractères minimum'
                          : 'Votre mot de passe'
                      }
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      required
                      className="w-full h-[42px] pl-3 pr-11 rounded-control bg-surface border border-border-hairline text-[14px] text-ink placeholder:text-ink-secondary/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label="Afficher ou masquer le mot de passe"
                      className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-control text-ink-secondary hover:text-ink hover:bg-surface-subtle transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="register-confirm" className="text-[12px] font-semibold text-ink">
                    Confirmer le mot de passe
                  </label>
                  <input
                    id="register-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Ressaisissez votre mot de passe"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError('');
                    }}
                    required
                    className="w-full h-[42px] px-3 rounded-control bg-surface border border-border-hairline text-[14px] text-ink placeholder:text-ink-secondary/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
                  />
                </div>
              )}

              {error && (
                <p className="text-[13px] font-medium text-danger bg-danger-container px-3 py-2.5 rounded-control leading-snug">
                  {error}
                </p>
              )}
              {infoMsg && (
                <div className="text-[13px] font-medium text-on-primary-wash bg-primary-wash px-3 py-2.5 rounded-control flex flex-col gap-2 leading-snug">
                  <span>{infoMsg}</span>
                  {directActionUrl && (
                    <a
                      href={directActionUrl}
                      className="inline-flex items-center gap-1 text-[12px] font-bold text-primary underline w-fit"
                    >
                      <span>Ouvrir le lien sécurisé →</span>
                    </a>
                  )}
                </div>
              )}

              {mode === 'password' && (
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="w-4 h-4 rounded-[4px] border-border-strong accent-primary"
                    />
                    <span className="text-[13px] text-ink-secondary">Se souvenir de moi</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[13px] font-semibold text-primary hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 w-full h-[42px] px-4 rounded-control bg-primary text-on-primary text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:bg-primary-pressed active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? 'Traitement…'
                    : mode === 'forgot'
                      ? 'Envoyer le lien de réinitialisation'
                      : mode === 'magic'
                        ? 'Envoyer le lien magique'
                        : mode === 'register'
                          ? 'Créer mon compte'
                          : 'Se connecter'}
                </span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>

              {mode === 'password' && settings.authMethods.magicLink && (
                <button
                  type="button"
                  onClick={() => switchMode('magic')}
                  className="w-full h-10 px-4 rounded-control bg-surface-subtle border border-border-hairline text-[13px] font-semibold text-ink hover:bg-surface hover:border-border-hover transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Wand2 className="w-4 h-4 text-primary" />
                  <span>Se connecter avec un lien magique</span>
                </button>
              )}
            </form>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] text-ink-secondary">
          <span>Accès protégé · PulseAdmin v2.4</span>
          <span aria-hidden="true">·</span>
          <Link href="/confidentialite" className="hover:text-ink hover:underline">
            Confidentialité
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/cgu" className="hover:text-ink hover:underline">
            CGU
          </Link>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={openCookieSettings}
            className="hover:text-ink hover:underline"
          >
            Cookies
          </button>
        </footer>
      </main>
    </div>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <ConnexionContent />
    </Suspense>
  );
}
