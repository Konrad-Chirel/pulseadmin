'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  DatabaseBackup,
  Download,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { formatFrNumber } from '@/components/ui/Badges';
import { SelectMenu } from '@/components/ui/SelectMenu';
import { usePulseAdmin } from '@/context/PulseAdminContext';

export default function ParametresGeneralPage() {
  const {
    settings,
    totalUsersDisplayCount,
    updateSettings,
    exportFullBackup,
    resetDemoStats,
    pushToast,
  } = usePulseAdmin();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [productName, setProductName] = useState(settings.productName);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(settings.logoDataUrl);
  const [customDomain, setCustomDomain] = useState(settings.customDomain);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [localeTimezone, setLocaleTimezone] = useState(settings.localeTimezone);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'archive' | null>(null);

  useEffect(() => {
    setProductName(settings.productName);
    setLogoDataUrl(settings.logoDataUrl);
    setCustomDomain(settings.customDomain);
    setSupportEmail(settings.supportEmail);
    setLocaleTimezone(settings.localeTimezone);
  }, [settings]);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      pushToast('Image trop lourde (512 Ko maximum)', { tone: 'danger' });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
        pushToast('Aperçu du logo mis à jour — pensez à enregistrer', { tone: 'info' });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const initials =
    productName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'NL';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(
      {
        productName: productName.trim() || 'Nova Learn',
        logoInitials: initials,
        logoDataUrl,
        customDomain: customDomain.trim(),
        supportEmail: supportEmail.trim(),
        localeTimezone,
      },
      'Identité de la plateforme'
    );
  };

  const handleCancel = () => {
    setProductName(settings.productName);
    setLogoDataUrl(settings.logoDataUrl);
    setCustomDomain(settings.customDomain);
    setSupportEmail(settings.supportEmail);
    setLocaleTimezone(settings.localeTimezone);
    pushToast('Modifications annulées', { tone: 'info' });
  };

  return (
    <AppShell breadcrumbs={['Paramètres', 'Général']}>
      {/* Page Header */}
      <section className="flex flex-col gap-1">
        <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
          Général
        </h1>
        <p className="text-[14px] font-medium text-ink-secondary">
          Gérez l&apos;identité de votre plateforme, les sauvegardes et les opérations critiques de
          l&apos;espace de travail.
        </p>
      </section>

      {/* ROW 1: Full-width White Card — Identité de la plateforme (NO left title column) */}
      <form
        onSubmit={handleSave}
        className="bg-surface border border-border-hairline rounded-card shadow-card overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-border-hairline flex flex-col gap-0.5">
          <h2 className="text-[16px] font-semibold text-ink">Identité de la plateforme</h2>
          <p className="text-[13px] text-ink-secondary">
            Nom, logo et coordonnées affichés dans l&apos;interface apprenant, les e-mails
            transactionnels et la page de connexion.
          </p>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Brand Preview Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border-hairline">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-card overflow-hidden">
                {logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoDataUrl}
                    alt="Logo de l'espace"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[16px] font-bold tracking-tight">{initials}</span>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold text-ink">Logo de l&apos;espace</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-control bg-surface border border-border-strong text-[12px] font-semibold text-ink hover:bg-surface-subtle transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-ink-secondary" />
                    <span>Changer le logo</span>
                  </button>
                  {logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl(undefined)}
                      className="inline-flex items-center gap-1 h-7 px-2 rounded-control text-[12px] font-medium text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Initiales</span>
                    </button>
                  )}
                </div>
                <span className="text-[12px] text-ink-secondary">
                  PNG, JPG, WebP ou SVG · 512 Ko maximum
                </span>
              </div>
            </div>

            {/* Live Brand Preview Pill */}
            <div className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-surface-subtle border border-border-hairline self-start sm:self-auto shrink-0">
              <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                Aperçu :
              </span>
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface border border-border-hairline shadow-card">
                <span className="w-5 h-5 rounded-badge bg-primary text-on-primary flex items-center justify-center text-[10px] font-bold overflow-hidden">
                  {logoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoDataUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </span>
                <span className="text-[13px] font-semibold text-ink">
                  {productName || 'Nova Learn'}
                </span>
              </span>
            </div>
          </div>

          {/* 2-Column Form Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="product-name" className="text-[12px] font-semibold text-ink">
                Nom du produit
              </label>
              <input
                id="product-name"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full h-10 px-3 rounded-control bg-surface border border-border-hairline text-[13px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="custom-domain" className="text-[12px] font-semibold text-ink">
                Domaine personnalisé
              </label>
              <div className="relative flex items-center">
                <input
                  id="custom-domain"
                  type="text"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  className="w-full h-10 pl-3 pr-24 rounded-control bg-surface border border-border-hairline font-mono text-[12px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <span className="absolute right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-badge bg-success-container text-on-success-container text-[11px] font-semibold pointer-events-none">
                  <ShieldCheck className="w-3 h-3" />
                  <span>SSL actif</span>
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="support-email" className="text-[12px] font-semibold text-ink">
                E-mail de support
              </label>
              <input
                id="support-email"
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-control bg-surface border border-border-hairline text-[13px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="locale-timezone" className="text-[12px] font-semibold text-ink">
                Langue &amp; fuseau horaire
              </label>
              <SelectMenu
                id="locale-timezone"
                ariaLabel="Langue et fuseau horaire"
                value={localeTimezone}
                onChange={setLocaleTimezone}
                openUp
                buttonClassName="bg-surface font-medium"
                options={[
                  { value: 'Français · Europe/Paris', label: 'Français · Europe/Paris' },
                  { value: 'Français · Africa/Porto-Novo', label: 'Français · Africa/Porto-Novo' },
                  { value: 'Français · America/Montreal', label: 'Français · America/Montreal' },
                  { value: 'English · UTC', label: 'English · UTC' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-surface-subtle border-t border-border-hairline grid grid-cols-2 sm:flex items-center justify-end gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="h-10 sm:h-9 px-3.5 rounded-control border border-border-strong sm:border-transparent text-[13px] font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="h-10 sm:h-9 px-4 rounded-control bg-primary text-on-primary text-[13px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all"
          >
            Enregistrer
          </button>
        </div>
      </form>

      {/* ROW 2: Balanced 50/50 Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Left: Export & sauvegarde */}
        <section className="bg-surface border border-border-hairline rounded-card shadow-card flex flex-col justify-between">
          <div className="px-5 py-4 border-b border-border-hairline flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold text-ink">Export &amp; sauvegarde</h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-badge bg-success-container text-on-success-container text-[12px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
              <span>Auto active</span>
            </span>
          </div>

          <div className="p-5 flex flex-col justify-between gap-5 flex-1">
            <div className="flex flex-col gap-3.5">
              <p className="text-[13px] text-ink-secondary">
                Archivez l&apos;ensemble des comptes, progressions et journaux d&apos;activité au
                format CSV.
              </p>

              <div className="flex items-center gap-3 p-3.5 rounded-control bg-surface-subtle border border-border-hairline">
                <span className="w-9 h-9 rounded-lg bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <DatabaseBackup className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">Dernière sauvegarde</p>
                  <p className="font-mono text-[12px] text-ink-secondary truncate">
                    {settings.lastBackupAt || "Aujourd'hui à 06:00"} · {formatFrNumber(totalUsersDisplayCount)} comptes
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={exportFullBackup}
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-control bg-surface border border-border-strong text-[13px] font-semibold text-ink hover:bg-surface-subtle transition-colors"
            >
              <Download className="w-4 h-4 text-ink-secondary" />
              <span>Exporter toutes les données (JSON)</span>
            </button>
          </div>
        </section>

        {/* Right: Zone sensible */}
        <section className="bg-surface border border-[#F3C5BF] rounded-card shadow-card flex flex-col">
          <div className="px-5 py-4 border-b border-[#F3C5BF]/60 flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold text-danger">Zone sensible</h2>
            <AlertTriangle className="w-4 h-4 text-danger shrink-0" />
          </div>

          <div className="divide-y divide-border-hairline flex-1 flex flex-col justify-center">
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">
                  Réinitialiser les statistiques
                </p>
                <p className="text-[12px] text-ink-secondary mt-0.5">
                  Remet les données de démonstration à leur état initial.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmAction('reset')}
                className="w-full sm:w-auto h-10 sm:h-9 px-3.5 rounded-control bg-surface border border-border-danger text-[13px] font-semibold text-danger hover:bg-danger-container transition-colors shrink-0 whitespace-nowrap"
              >
                Réinitialiser
              </button>
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">
                  Archiver l&apos;espace de travail
                </p>
                <p className="text-[12px] text-ink-secondary mt-0.5">
                  Suspend l&apos;accès des membres et passe en lecture seule.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmAction('archive')}
                className="w-full sm:w-auto h-10 sm:h-9 px-3.5 rounded-control bg-surface border border-border-danger text-[13px] font-semibold text-danger hover:bg-danger-container transition-colors shrink-0 whitespace-nowrap"
              >
                Archiver
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Confirmation Modal for Danger Zone */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmAction(null)}
        >
          <div
            className="w-full max-w-[400px] bg-surface border border-border-hairline rounded-card p-6 shadow-elevated flex flex-col items-center text-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="w-12 h-12 rounded-full bg-danger-container text-danger flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-[17px] font-bold text-ink">
                {confirmAction === 'reset'
                  ? 'Réinitialiser la démonstration ?'
                  : "Archiver l'espace de travail ?"}
              </h3>
              <p className="text-[13px] text-ink-secondary mt-1">
                {confirmAction === 'reset'
                  ? 'Toutes vos modifications locales (utilisateurs, rôles, logs) seront remises à leur état d’origine.'
                  : 'La plateforme passera en mode maintenance / lecture seule immédiatement.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full pt-1">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="h-10 rounded-control border border-border-strong text-[14px] font-semibold text-ink hover:bg-surface-subtle"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction === 'reset') {
                    resetDemoStats();
                  } else {
                    updateSettings({ maintenanceMode: true }, 'Archivage (mode maintenance)');
                  }
                  setConfirmAction(null);
                }}
                className="h-10 rounded-control bg-danger text-white text-[14px] font-semibold hover:bg-danger/90"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
