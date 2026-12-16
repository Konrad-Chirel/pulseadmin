'use client';

import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Globe,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ToggleSwitch } from '@/components/ui/Badges';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import type { AccessMode } from '@/types/pulseadmin';

const ACCESS_MODES: {
  id: AccessMode;
  title: string;
  desc: string;
  icon: typeof Globe;
}[] = [
  {
    id: 'open',
    title: 'Ouvert à tous',
    desc: 'Tout visiteur peut créer un compte immédiatement.',
    icon: Globe,
  },
  {
    id: 'manual',
    title: 'Validation manuelle',
    desc: 'Un admin approuve chaque demande avant accès.',
    icon: UserCheck,
  },
  {
    id: 'invite',
    title: 'Sur invitation uniquement',
    desc: 'Seuls les membres invités par e-mail peuvent rejoindre.',
    icon: Lock,
  },
];

export default function ParametresInscriptionsPage() {
  const { settings, updateSettings, pushToast } = usePulseAdmin();

  const [accessMode, setAccessMode] = useState<AccessMode>(settings.accessMode);
  const [authMethods, setAuthMethods] = useState(settings.authMethods);
  const [domains, setDomains] = useState<string[]>(settings.allowedDomains);
  const [domainInput, setDomainInput] = useState('');
  const [restrictDomains, setRestrictDomains] = useState(settings.restrictDomains);
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [maintenanceWindow, setMaintenanceWindow] = useState(settings.maintenanceWindow);

  useEffect(() => {
    setAccessMode(settings.accessMode);
    setAuthMethods(settings.authMethods);
    setDomains(settings.allowedDomains);
    setRestrictDomains(settings.restrictDomains);
    setMaintenanceMode(settings.maintenanceMode);
    setMaintenanceWindow(settings.maintenanceWindow);
  }, [settings]);

  const dirtyCount = [
    accessMode !== settings.accessMode,
    JSON.stringify(authMethods) !== JSON.stringify(settings.authMethods),
    JSON.stringify(domains) !== JSON.stringify(settings.allowedDomains),
    restrictDomains !== settings.restrictDomains,
    maintenanceMode !== settings.maintenanceMode,
    maintenanceWindow !== settings.maintenanceWindow,
  ].filter(Boolean).length;

  const activeMethodsCount = Object.values(authMethods).filter(Boolean).length;

  const addDomain = () => {
    const raw = domainInput.trim().toLowerCase();
    if (!raw) return;
    const formatted = raw.startsWith('@') ? raw : `@${raw}`;
    if (!domains.includes(formatted)) {
      setDomains((prev) => [...prev, formatted]);
    }
    setDomainInput('');
  };

  const handleSave = () => {
    updateSettings(
      {
        accessMode,
        authMethods,
        allowedDomains: domains,
        restrictDomains,
        maintenanceMode,
        maintenanceWindow,
      },
      'Inscriptions & accès'
    );
  };

  const handleReset = () => {
    setAccessMode(settings.accessMode);
    setAuthMethods(settings.authMethods);
    setDomains(settings.allowedDomains);
    setRestrictDomains(settings.restrictDomains);
    setMaintenanceMode(settings.maintenanceMode);
    setMaintenanceWindow(settings.maintenanceWindow);
    pushToast('Modifications annulées', { tone: 'info' });
  };

  return (
    <AppShell breadcrumbs={['Paramètres', 'Inscriptions & accès']}>
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
            Inscriptions &amp; accès
          </h1>
          <p className="text-[14px] font-medium text-ink-secondary">
            Définissez comment les nouveaux membres accèdent à {settings.productName}.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12px] font-semibold self-start sm:self-auto whitespace-nowrap ${
            accessMode === 'invite'
              ? 'bg-warning-container text-on-warning-container'
              : 'bg-success-container text-on-success-container'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              accessMode === 'invite' ? 'bg-warning' : 'bg-success'
            }`}
            aria-hidden="true"
          />
          <span>
            {accessMode === 'open'
              ? 'Inscriptions ouvertes'
              : accessMode === 'manual'
                ? 'Validation manuelle active'
                : 'Accès sur invitation'}
          </span>
        </span>
      </section>

      {/* Row 1: 3 Selectable Radio Cards — Mode d'inscription */}
      <section className="bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col gap-4">
        <div>
          <h2 className="text-[16px] font-semibold text-ink">Mode d&apos;inscription</h2>
          <p className="text-[13px] text-ink-secondary mt-0.5">
            Choisissez la politique d&apos;ouverture des comptes pour votre espace de travail.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Mode d'inscription"
          className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
        >
          {ACCESS_MODES.map((m) => {
            const selected = accessMode === m.id;
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setAccessMode(m.id)}
                className={`text-left p-4 rounded-xl flex flex-col gap-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  selected
                    ? 'border-2 border-primary bg-primary-wash/50 dark:bg-primary-wash/40'
                    : 'border border-border-hairline bg-surface hover:border-border-hover'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-primary-wash text-primary'
                        : 'bg-surface-muted text-ink-secondary'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.6} />
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      selected ? 'border-2 border-primary' : 'border border-border-strong'
                    }`}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        selected ? 'bg-primary' : 'bg-transparent'
                      }`}
                    />
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[14px] font-semibold text-ink">{m.title}</span>
                  <span className="text-[12px] text-ink-secondary leading-[18px]">{m.desc}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Row 2: Méthodes de connexion (2x2 Grid) */}
      <section className="bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Méthodes de connexion</h2>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              Activez les fournisseurs d&apos;authentification et les exigences de sécurité pour vos
              utilisateurs.
            </p>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-badge bg-surface-subtle border border-border-hairline font-mono text-[12px] font-medium text-ink-secondary self-start sm:self-auto whitespace-nowrap tabular-nums">
            {activeMethodsCount} / 4 actives
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Provider 1 */}
          <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-border-hairline bg-surface-subtle">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-primary-wash text-primary flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">E-mail &amp; mot de passe</p>
                <p className="text-[12px] text-ink-secondary">
                  Connexion classique avec règle de mot de passe fort
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={authMethods.emailPassword}
              onChange={() =>
                setAuthMethods((p) => ({ ...p, emailPassword: !p.emailPassword }))
              }
              ariaLabel="Activer E-mail et mot de passe"
            />
          </div>

          {/* Provider 2 */}
          <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-border-hairline bg-surface-subtle">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-surface border border-border-hairline flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">Google Workspace / OAuth</p>
                <p className="text-[12px] text-ink-secondary">
                  Connexion en 1 clic avec compte Google
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={authMethods.googleOAuth}
              onChange={() => setAuthMethods((p) => ({ ...p, googleOAuth: !p.googleOAuth }))}
              ariaLabel="Activer Google Workspace OAuth"
            />
          </div>

          {/* Provider 3 */}
          <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-border-hairline bg-surface-subtle">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-surface-muted text-ink-secondary flex items-center justify-center shrink-0">
                <Wand2 className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">
                  Lien magique (sans mot de passe)
                </p>
                <p className="text-[12px] text-ink-secondary">
                  Envoi d&apos;un lien temporaire par e-mail
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={authMethods.magicLink}
              onChange={() => setAuthMethods((p) => ({ ...p, magicLink: !p.magicLink }))}
              ariaLabel="Activer Lien magique"
            />
          </div>

          {/* Provider 4 */}
          <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-border-hairline bg-surface-subtle">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-primary-wash text-primary flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-semibold text-ink">
                    Double authentification (2FA) Admins
                  </p>
                  <span className="px-1.5 py-0.5 rounded-badge bg-success-container text-on-success-container text-[11px] font-semibold">
                    Recommandé
                  </span>
                </div>
                <p className="text-[12px] text-ink-secondary">
                  Code TOTP exigé à chaque connexion administrateur
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={authMethods.admin2FA}
              onChange={() => setAuthMethods((p) => ({ ...p, admin2FA: !p.admin2FA }))}
              ariaLabel="Activer Double authentification 2FA Admins"
            />
          </div>
        </div>
      </section>

      {/* Row 3: 2-Column Bento (Domaines e-mail + Mode maintenance) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch pb-16">
        {/* Domaines e-mail autorisés */}
        <section className="bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3.5">
            <div>
              <h2 className="text-[16px] font-semibold text-ink">Domaines e-mail autorisés</h2>
              <p className="text-[13px] text-ink-secondary mt-0.5">
                Les utilisateurs inscrits avec ces domaines sont validés automatiquement.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-control bg-surface-subtle border border-border-hairline focus-within:bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              {domains.map((dom) => (
                <span
                  key={dom}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-badge bg-primary-wash text-on-primary-wash font-mono text-[12px] font-medium"
                >
                  <span>{dom}</span>
                  <button
                    type="button"
                    onClick={() => setDomains((prev) => prev.filter((d) => d !== dom))}
                    aria-label={`Retirer ${dom}`}
                    className="hover:text-ink"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}

              <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                <input
                  type="text"
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDomain();
                    }
                  }}
                  placeholder="@entreprise.fr"
                  className="flex-1 min-w-[110px] h-8 px-1 bg-transparent text-[13px] text-ink placeholder:text-ink-muted focus:outline-none"
                />
                {domainInput.trim() && (
                  <button
                    type="button"
                    onClick={addDomain}
                    className="h-7 px-2.5 rounded-badge bg-primary text-white text-[12px] font-semibold hover:bg-primary-hover transition-colors shrink-0"
                  >
                    Ajouter
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-border-hairline">
            <span className="text-[13px] font-medium text-ink">
              Restreindre uniquement à ces domaines
            </span>
            <ToggleSwitch
              checked={restrictDomains}
              onChange={() => setRestrictDomains((p) => !p)}
              ariaLabel="Restreindre uniquement à ces domaines"
            />
          </div>
        </section>

        {/* Mode maintenance */}
        <section className="bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold text-ink">Mode maintenance</h2>
                <span
                  className={`px-2 py-0.5 rounded-badge text-[12px] font-semibold ${
                    maintenanceMode
                      ? 'bg-danger-container text-on-danger-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {maintenanceMode ? 'Actif' : 'Inactif'}
                </span>
              </div>
              <ToggleSwitch
                checked={maintenanceMode}
                onChange={() => setMaintenanceMode((p) => !p)}
                ariaLabel="Activer le mode maintenance"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 px-3 py-2.5 rounded-control bg-surface-subtle border border-border-hairline">
              <span className="inline-flex items-center gap-2 text-[13px] text-ink-secondary shrink-0">
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>Prochaine fenêtre :</span>
              </span>
              <input
                type="text"
                aria-label="Date de maintenance planifiée"
                value={maintenanceWindow}
                onChange={(e) => setMaintenanceWindow(e.target.value)}
                className="bg-transparent text-left sm:text-right font-mono text-[12px] font-medium text-ink focus:outline-none w-full sm:w-40"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              Aperçu bannière utilisateur
            </span>
            <div className="px-3 py-2.5 rounded-control bg-warning-container border border-warning/20 flex items-start sm:items-center gap-2">
              <Wrench className="w-4 h-4 text-on-warning-container shrink-0 mt-0.5 sm:mt-0" />
              <span className="text-[12px] font-medium text-on-warning-container leading-snug">
                Maintenance prévue le {maintenanceWindow} · Retour sous 30 min.
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Floating Sticky Save Bar (appears when changes exist) */}
      {dirtyCount > 0 && (
        <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[680px] bg-surface border border-border-hairline rounded-xl px-3.5 sm:px-4 py-3 shadow-elevated flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-accent-tangerine shrink-0" aria-hidden="true" />
            <span className="text-[13px] font-semibold text-ink truncate">
              {dirtyCount} modification{dirtyCount > 1 ? 's' : ''} non enregistrée
              {dirtyCount > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="h-9 px-3 rounded-control text-[13px] font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-4 rounded-control bg-primary text-on-primary text-[13px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98]"
            >
              Enregistrer
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
