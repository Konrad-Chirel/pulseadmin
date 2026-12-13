'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ToggleSwitch } from '@/components/ui/Badges';
import { SelectMenu } from '@/components/ui/SelectMenu';
import { usePulseAdmin } from '@/context/PulseAdminContext';

export default function ParametresSecuritePage() {
  const { settings, updateSettings, regenerateApiKey, pushToast } = usePulseAdmin();
  const [sec, setSec] = useState(settings.security);
  const [copiedKey, setCopiedKey] = useState(false);
  const [freshFullKey, setFreshFullKey] = useState<string | null>(null);

  useEffect(() => {
    setSec(settings.security);
  }, [settings.security]);

  const isDirty = JSON.stringify(sec) !== JSON.stringify(settings.security);
  const apiKeySuffix = settings.apiKeySuffix || '••••';

  const handleSave = () => {
    updateSettings({ security: sec }, 'Politique de sécurité');
  };

  const handleCancel = () => {
    setSec(settings.security);
    pushToast('Modifications annulées', { tone: 'info' });
  };

  const handleCopyKey = async () => {
    if (!freshFullKey) {
      pushToast(
        'Par sécurité, la clé complète n’est affichée qu’une seule fois lors de sa génération. Cliquez sur Régénérer.',
        { tone: 'info' }
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(freshFullKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
      pushToast('Clé API copiée dans le presse-papiers', { tone: 'info' });
    } catch {
      pushToast(`Clé : sk_live_••••••••${apiKeySuffix}`, { tone: 'info' });
    }
  };

  return (
    <AppShell breadcrumbs={['Paramètres', 'Sécurité']}>
      <section className="flex flex-col gap-1">
        <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
          Sécurité
        </h1>
        <p className="text-[14px] font-medium text-ink-secondary">
          Renforcez la protection des sessions administrateur et des clés d&apos;accès de{' '}
          {settings.productName}.
        </p>
      </section>

      <section className="bg-surface border border-border-hairline rounded-card shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-hairline flex flex-wrap items-start sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold text-ink">Règles de session &amp; mots de passe</h2>
            <p className="text-[13px] text-ink-secondary">
              Appliquées immédiatement à l&apos;ensemble des comptes de l&apos;organisation.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-badge bg-success-container text-on-success-container text-[12px] font-semibold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Protégé</span>
          </span>
        </div>

        <div className="divide-y divide-border-hairline">
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-semibold text-ink">
                Exiger un mot de passe complexe (12+ caractères)
              </p>
              <p className="text-[13px] text-ink-secondary">
                Impose majuscules, chiffres et caractères spéciaux à l&apos;inscription.
              </p>
            </div>
            <ToggleSwitch
              checked={sec.enforceStrongPassword}
              onChange={() =>
                setSec((p) => ({ ...p, enforceStrongPassword: !p.enforceStrongPassword }))
              }
              ariaLabel="Exiger un mot de passe complexe"
            />
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-semibold text-ink">
                Alerter lors d&apos;une nouvelle connexion Admin
              </p>
              <p className="text-[13px] text-ink-secondary">
                Envoie un avertissement si un administrateur se connecte depuis un nouvel appareil.
              </p>
            </div>
            <ToggleSwitch
              checked={sec.notifyNewAdminLogin}
              onChange={() =>
                setSec((p) => ({ ...p, notifyNewAdminLogin: !p.notifyNewAdminLogin }))
              }
              ariaLabel="Alerter nouvelle connexion Admin"
            />
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="session-timeout" className="text-[12px] font-semibold text-ink">
                Expiration automatique des sessions (heures)
              </label>
              <SelectMenu
                id="session-timeout"
                ariaLabel="Expiration automatique des sessions"
                value={String(sec.sessionTimeoutHours)}
                onChange={(val) => setSec((p) => ({ ...p, sessionTimeoutHours: Number(val) }))}
                openUp
                buttonClassName="bg-surface font-medium"
                options={[
                  { value: '8', label: '8 heures' },
                  { value: '24', label: '24 heures (Recommandé)' },
                  { value: '72', label: '72 heures' },
                  { value: '168', label: '7 jours' },
                ]}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="max-attempts" className="text-[12px] font-semibold text-ink">
                Seuil d&apos;alerte avant blocage temporaire
              </label>
              <SelectMenu
                id="max-attempts"
                ariaLabel="Seuil d'alerte avant blocage temporaire"
                value={String(sec.maxLoginAttempts)}
                onChange={(val) => setSec((p) => ({ ...p, maxLoginAttempts: Number(val) }))}
                openUp
                buttonClassName="bg-surface font-medium"
                options={[
                  { value: '3', label: '3 tentatives échouées' },
                  { value: '5', label: '5 tentatives échouées (Recommandé)' },
                  { value: '10', label: '10 tentatives échouées' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-surface-subtle border-t border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-[12px] font-medium text-ink-secondary">
            {isDirty ? 'Modifications non enregistrées' : 'Politique de sécurité à jour'}
          </span>
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            {isDirty && (
              <button
                type="button"
                onClick={handleCancel}
                className="h-10 sm:h-9 px-3.5 rounded-control border border-border-strong sm:border-transparent text-[13px] font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors"
              >
                Annuler
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className={`${isDirty ? '' : 'col-span-2'} sm:w-auto h-10 sm:h-9 px-4 rounded-control bg-primary text-on-primary text-[13px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98]`}
            >
              Enregistrer la sécurité
            </button>
          </div>
        </div>
      </section>

      <section className="bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-lg bg-primary-wash text-primary flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Clé d&apos;accès Production</h2>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              Clé active :{' '}
              <span className="font-mono text-[12px] text-ink font-semibold">
                sk_live_••••••••{apiKeySuffix}
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyKey}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-control bg-surface-subtle border border-border-hairline text-[13px] font-semibold text-ink hover:bg-surface hover:border-border-hover transition-colors"
          >
            {copiedKey ? (
              <>
                <Check className="w-4 h-4 text-success" />
                <span>Copié</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-ink-secondary" />
                <span>Copier</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={async () => {
              const created = await regenerateApiKey();
              if (created) setFreshFullKey(created);
            }}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-control bg-surface border border-border-strong text-[13px] font-semibold text-ink hover:bg-surface-subtle shrink-0"
          >
            <RefreshCw className="w-4 h-4 text-ink-secondary" />
            <span>Régénérer</span>
          </button>
        </div>
      </section>
    </AppShell>
  );
}
