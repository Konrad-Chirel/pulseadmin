'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  LockOpen,
  Mail,
  Send,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { RoleBadge, StatusBadge } from '@/components/ui/Badges';
import { SelectMenu } from '@/components/ui/SelectMenu';
import type { PlatformUser, UserPlan } from '@/types/pulseadmin';

interface UserProfileDrawerProps {
  user: PlatformUser | null;
  onClose: () => void;
  onRequestToggleLock: (user: PlatformUser) => void;
}

export function UserProfileDrawer({
  user,
  onClose,
  onRequestToggleLock,
}: UserProfileDrawerProps) {
  const {
    roles,
    settings,
    changeUserRole,
    changeUserPlan,
    approveUser,
    sendUserEmail,
    sendPasswordReset,
    pushToast,
  } = usePulseAdmin();
  const [tab, setTab] = useState<'profil' | 'activite' | 'securite'>('profil');
  const [copied, setCopied] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    setComposerOpen(false);
    setResetSent(false);
    setEmailSubject('');
    setEmailBody('');
  }, [user?.id]);

  if (!user) return null;

  const isAdmin = user.roleId === 'admin';
  const isSuspended = user.status === 'Suspendu';
  const isPendingOrInvited = user.status === 'En attente' || user.status === 'Invité';

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    sendUserEmail(
      user.id,
      emailSubject || `Suivi de votre compte ${settings.productName}`,
      emailBody || `Bonjour ${user.name}, l'équipe ${settings.productName} vous contacte au sujet de votre compte.`
    );
    setComposerOpen(false);
    setEmailSubject('');
    setEmailBody('');
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(user.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast(`ID copié : ${user.id}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 dark:bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-user-name"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-[480px] h-dvh bg-surface border-l border-border-hairline shadow-elevated flex flex-col overflow-hidden pt-[env(safe-area-inset-top)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-6 pb-4 flex flex-col gap-3.5 sm:gap-4 border-b border-border-hairline">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-12 h-12 rounded-full bg-primary-wash text-on-primary-wash text-[15px] font-bold flex items-center justify-center shrink-0">
                {user.initials}
              </span>
              <div className="flex flex-col min-w-0">
                <h2
                  id="drawer-user-name"
                  className="text-[20px] font-bold text-ink tracking-[-0.015em] truncate"
                >
                  {user.name}
                </h2>
                <span className="text-[13px] text-ink-secondary truncate">{user.email}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fiche"
              className="w-10 h-10 rounded-control bg-surface-subtle border border-border-hairline inline-flex items-center justify-center text-ink hover:bg-surface-muted active:scale-95 transition-all shrink-0"
            >
              <X className="w-[22px] h-[22px]" strokeWidth={2} />
            </button>
          </div>

          {/* Badges Row */}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={user.status} />
            <RoleBadge roleLabel={user.roleLabel} />
            <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary text-[12px] font-semibold">
              {user.plan}
            </span>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {isPendingOrInvited && (
              <button
                type="button"
                onClick={() => approveUser(user.id)}
                className="h-9 px-3.5 rounded-control bg-success text-white text-[13px] font-semibold hover:bg-success/90 active:scale-[0.98] transition-all inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Approuver</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                changeUserRole(
                  user.id,
                  isAdmin ? 'user' : 'admin',
                  isAdmin ? 'Rétrogradation manuelle' : 'Promotion depuis la fiche utilisateur'
                )
              }
              className="h-9 px-3.5 rounded-control bg-primary text-on-primary text-[13px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all"
            >
              {isAdmin ? 'Passer Utilisateur' : 'Promouvoir en Admin'}
            </button>
            <button
              type="button"
              onClick={() => {
                setComposerOpen((prev) => !prev);
                setTab('profil');
              }}
              className={`h-9 px-3.5 rounded-control border text-[13px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                composerOpen
                  ? 'bg-primary-wash border-primary/30 text-on-primary-wash'
                  : 'bg-surface border-border-strong text-ink hover:bg-surface-subtle'
              }`}
            >
              <Mail className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Envoyer un e-mail</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestToggleLock(user)}
              className={`h-9 px-3.5 rounded-control text-[13px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                isSuspended
                  ? 'bg-success-container text-on-success-container hover:bg-success hover:text-white'
                  : 'bg-surface border border-border-danger text-danger hover:bg-danger-container'
              }`}
            >
              {isSuspended ? (
                <>
                  <LockOpen className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>Réactiver</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>Désactiver</span>
                </>
              )}
            </button>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-5 -mb-4 pt-1" role="tablist">
            {(
              [
                { id: 'profil', label: 'Profil' },
                { id: 'activite', label: 'Activité' },
                { id: 'securite', label: 'Sécurité' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`pb-3 text-[13px] font-semibold border-b-2 transition-colors ${
                  tab === t.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-ink-secondary hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] flex flex-col gap-5">
          {tab === 'profil' && (
            <>
              {/* Inline Quick Email Composer */}
              {composerOpen && (
                <form
                  onSubmit={handleSendEmail}
                  className="rounded-card bg-primary-wash/35 border border-primary/25 p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-ink">
                      Message à {user.name}
                    </span>
                    <a
                      href={`mailto:${user.email}?subject=${encodeURIComponent(
                        emailSubject || `Votre compte ${settings.productName}`
                      )}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                    >
                      <span>Ouvrir Mail</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder={`Objet : Suivi de votre compte ${settings.productName}`}
                    className="w-full h-9 px-3 rounded-control bg-surface border border-border-hairline text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder={`Bonjour ${user.name.split(' ')[0]}, nous vous contactons au sujet de votre accès…`}
                    className="w-full p-2.5 rounded-control bg-surface border border-border-hairline text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none resize-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setComposerOpen(false)}
                      className="h-8 px-3 rounded-control text-[12px] font-semibold text-ink-secondary hover:bg-surface"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="h-8 px-3.5 rounded-control bg-primary text-white text-[12px] font-semibold hover:bg-primary-hover inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3 h-3" />
                      <span>Envoyer</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-card bg-surface-subtle border border-border-hairline p-4 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] font-semibold text-ink-muted">Inscription</p>
                  <p className="mt-0.5 font-mono text-[13px] font-medium text-ink tabular-nums">
                    {user.registeredAt}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-ink-muted">Dernière connexion</p>
                  <p className="mt-0.5 text-[13px] font-medium text-ink">{user.lastActive}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-ink-muted">Pays</p>
                  <p className="mt-0.5 text-[13px] font-medium text-ink">{user.country}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-ink-muted">Appareil</p>
                  <p className="mt-0.5 text-[13px] font-medium text-ink">{user.device}</p>
                </div>
                <div className="col-span-2 pt-2 border-t border-border-hairline flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-ink-muted">ID utilisateur</p>
                    <p className="mt-0.5 font-mono text-[12px] font-medium text-ink">{user.id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="h-8 px-2.5 rounded-control bg-surface border border-border-hairline text-[12px] font-semibold text-ink-secondary hover:text-ink inline-flex items-center gap-1.5"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-success" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 3 Mini Stats */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="p-3 sm:p-3.5 rounded-card bg-surface border border-border-hairline">
                  <p className="text-[11px] font-semibold text-ink-secondary leading-tight">Sessions</p>
                  <p className="mt-1 text-[20px] sm:text-[22px] font-bold text-ink tabular-nums">
                    {user.sessionsMonth}
                  </p>
                </div>
                <div className="p-3 sm:p-3.5 rounded-card bg-surface border border-border-hairline">
                  <p className="text-[11px] font-semibold text-ink-secondary leading-tight">Cours</p>
                  <p className="mt-1 text-[20px] sm:text-[22px] font-bold text-ink tabular-nums">
                    {user.completedCourses}
                  </p>
                </div>
                <div className="p-3 sm:p-3.5 rounded-card bg-surface border border-border-hairline">
                  <p className="text-[11px] font-semibold text-ink-secondary leading-tight">Tickets</p>
                  <p className="mt-1 text-[20px] sm:text-[22px] font-bold text-ink tabular-nums">
                    {user.supportTickets}
                  </p>
                </div>
              </div>

              {/* Role & Plan Switchers */}
              <div className="rounded-card bg-surface border border-border-hairline divide-y divide-border-hairline">
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-ink">Rôle assigné</p>
                    <p className="text-[12px] text-ink-secondary">
                      Change immédiatement les droits dans {settings.productName}.
                    </p>
                  </div>
                  <SelectMenu
                    ariaLabel="Changer le rôle"
                    value={user.roleId}
                    onChange={(val) => changeUserRole(user.id, val)}
                    openUp
                    align="right"
                    className="w-full sm:w-44"
                    buttonClassName="h-10 sm:h-9 bg-surface-subtle border-border-strong"
                    options={roles
                      .filter((r) => !r.isSystem)
                      .map((r) => ({ value: r.id, label: r.name }))}
                  />
                </div>

                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-ink">Forfait (Plan)</p>
                    <p className="text-[12px] text-ink-secondary">
                      Ajuste le niveau d&apos;abonnement du compte.
                    </p>
                  </div>
                  <SelectMenu
                    ariaLabel="Changer le plan"
                    value={user.plan}
                    onChange={(val) => changeUserPlan(user.id, val as UserPlan)}
                    openUp
                    align="right"
                    className="w-full sm:w-44"
                    buttonClassName="h-10 sm:h-9 bg-surface-subtle border-border-strong"
                    options={[
                      { value: 'Free', label: 'Free' },
                      { value: 'Pro', label: 'Pro' },
                      { value: 'Team', label: 'Team' },
                    ]}
                  />
                </div>
              </div>

              {/* Recent Activity */}
              <div className="flex flex-col gap-3">
                <h3 className="text-[14px] font-semibold text-ink">Activité récente</h3>
                <ul className="flex flex-col divide-y divide-border-hairline border border-border-hairline rounded-card bg-surface overflow-hidden">
                  {user.recentEvents.map((ev, i) => (
                    <li key={i} className="px-4 py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink">{ev.title}</p>
                        <p className="text-[12px] text-ink-secondary">{ev.detail}</p>
                      </div>
                      <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap shrink-0">
                        {ev.time}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {tab === 'activite' && (
            <div className="flex flex-col gap-3">
              <p className="text-[13px] text-ink-secondary">
                Historique complet des événements liés à <strong>{user.name}</strong>.
              </p>
              <ul className="flex flex-col divide-y divide-border-hairline border border-border-hairline rounded-card bg-surface">
                {user.recentEvents.map((ev, i) => (
                  <li key={i} className="px-4 py-3.5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-semibold text-ink">{ev.title}</p>
                      <p className="text-[12px] text-ink-secondary mt-0.5">{ev.detail}</p>
                    </div>
                    <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {ev.time}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'securite' && (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-card bg-surface-subtle border border-border-hairline flex items-start gap-3">
                <span className="w-9 h-9 rounded-control bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-ink">
                    Double authentification (2FA)
                  </p>
                  <p className="text-[12px] text-ink-secondary mt-0.5">
                    {isAdmin
                      ? 'Active et obligatoire pour les comptes Admin.'
                      : 'Optionnelle pour les comptes Utilisateur standard.'}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-card bg-surface border border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Shield className="w-4 h-4 text-ink-secondary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">
                      Réinitialiser le mot de passe
                    </p>
                    <p className="text-[12px] text-ink-secondary">
                      Envoie un lien sécurisé valable 30 minutes.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sendPasswordReset(user.id);
                    setResetSent(true);
                  }}
                  className={`w-full sm:w-auto h-10 sm:h-9 px-3 rounded-control border text-[12px] font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors ${
                    resetSent
                      ? 'bg-success-container border-success/30 text-on-success-container'
                      : 'bg-surface border-border-strong text-ink hover:bg-surface-subtle'
                  }`}
                >
                  {resetSent ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Lien envoyé</span>
                    </>
                  ) : (
                    <span>Envoyer</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
