'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Mail } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ToggleSwitch } from '@/components/ui/Badges';
import { usePulseAdmin } from '@/context/PulseAdminContext';

export default function ParametresNotificationsPage() {
  const { settings, updateSettings, pushToast } = usePulseAdmin();
  const [notif, setNotif] = useState(settings.notifications);

  useEffect(() => {
    setNotif(settings.notifications);
  }, [settings.notifications]);

  const isDirty = JSON.stringify(notif) !== JSON.stringify(settings.notifications);

  const handleSave = () => {
    updateSettings({ notifications: notif }, 'Préférences de notifications');
  };

  const handleCancel = () => {
    setNotif(settings.notifications);
    pushToast('Modifications annulées', { tone: 'info' });
  };

  return (
    <AppShell breadcrumbs={['Paramètres', 'Notifications']}>
      <section className="flex flex-col gap-1">
        <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
          Notifications
        </h1>
        <p className="text-[14px] font-medium text-ink-secondary">
          Choisissez les alertes critiques et récapitulatifs reçus par votre équipe d&apos;administration.
        </p>
      </section>

      <section className="bg-surface border border-border-hairline rounded-card shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-hairline flex items-center gap-3">
          <span className="w-9 h-9 rounded-lg bg-primary-wash text-primary flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Alertes par e-mail</h2>
            <p className="text-[13px] text-ink-secondary">
              Envoyées à <span className="font-medium text-ink">{settings.supportEmail}</span>
            </p>
          </div>
        </div>

        <div className="divide-y divide-border-hairline">
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-semibold text-ink">Alertes sécurité immédiates</p>
              <p className="text-[13px] text-ink-secondary">
                Tentatives de connexion répétées, comptes suspendus automatiquement.
              </p>
            </div>
            <ToggleSwitch
              checked={notif.emailSecurityAlerts}
              onChange={() =>
                setNotif((p) => ({ ...p, emailSecurityAlerts: !p.emailSecurityAlerts }))
              }
              ariaLabel="Alertes sécurité immédiates"
            />
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-semibold text-ink">
                Résumé quotidien des nouvelles inscriptions
              </p>
              <p className="text-[13px] text-ink-secondary">
                Reçu chaque matin à 08:30 avec le nombre de comptes en attente.
              </p>
            </div>
            <ToggleSwitch
              checked={notif.emailNewSignupsDigest}
              onChange={() =>
                setNotif((p) => ({ ...p, emailNewSignupsDigest: !p.emailNewSignupsDigest }))
              }
              ariaLabel="Résumé quotidien des inscriptions"
            />
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-semibold text-ink">Rapport hebdomadaire d&apos;activité</p>
              <p className="text-[13px] text-ink-secondary">
                Synthèse des revenus (MRR), rétention et croissance chaque lundi.
              </p>
            </div>
            <ToggleSwitch
              checked={notif.emailWeeklyReport}
              onChange={() =>
                setNotif((p) => ({ ...p, emailWeeklyReport: !p.emailWeeklyReport }))
              }
              ariaLabel="Rapport hebdomadaire"
            />
          </div>
        </div>
      </section>

      <section className="bg-surface border border-border-hairline rounded-card shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-hairline flex items-center gap-3">
          <span className="w-9 h-9 rounded-lg bg-surface-muted text-ink-secondary flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Notifications dans PulseAdmin</h2>
            <p className="text-[13px] text-ink-secondary">
              Pastille dans la barre supérieure en temps réel.
            </p>
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[14px] font-semibold text-ink">
              Changements de rôles et permissions
            </p>
            <p className="text-[13px] text-ink-secondary">
              Notifie les Super admins lorsqu&apos;un membre change de rôle.
            </p>
          </div>
          <ToggleSwitch
            checked={notif.inAppRoleChanges}
            onChange={() => setNotif((p) => ({ ...p, inAppRoleChanges: !p.inAppRoleChanges }))}
            ariaLabel="Notifier changements de rôles"
          />
        </div>

        <div className="px-5 py-3.5 bg-surface-subtle border-t border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-[12px] font-medium text-ink-secondary">
            {isDirty ? 'Modifications non enregistrées' : 'Préférences à jour'}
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
              Enregistrer les préférences
            </button>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
