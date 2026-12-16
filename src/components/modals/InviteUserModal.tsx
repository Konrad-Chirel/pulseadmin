'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, UserPlus, X } from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { SelectMenu } from '@/components/ui/SelectMenu';
import type { RoleId, UserPlan } from '@/types/pulseadmin';

export function InviteUserModal() {
  const { inviteModalOpen, setInviteModalOpen, roles, settings, inviteUser } = usePulseAdmin();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState<RoleId>('user');
  const [plan, setPlan] = useState<UserPlan>('Pro');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentResult, setSentResult] = useState<{
    email: string;
    delivered: boolean;
    warning?: string;
    acceptUrl?: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!inviteModalOpen) return null;

  const closeAndReset = () => {
    setName('');
    setEmail('');
    setRoleId('user');
    setPlan('Pro');
    setError('');
    setSubmitting(false);
    setSentResult(null);
    setCopiedLink(false);
    setInviteModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Veuillez saisir le nom complet.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Adresse e-mail invalide.');
      return;
    }
    if (settings.restrictDomains && settings.allowedDomains.length > 0) {
      const lower = email.trim().toLowerCase();
      const allowed = settings.allowedDomains.some((d) => lower.endsWith(d.toLowerCase()));
      if (!allowed) {
        setError(
          `Domaine non autorisé. Domaines acceptés : ${settings.allowedDomains.join(', ')}.`
        );
        return;
      }
    }

    setSubmitting(true);
    setError('');
    const result = await inviteUser({ name, email, roleId, plan });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || "Impossible d'envoyer l'invitation.");
      return;
    }

    setSentResult({
      email: email.trim().toLowerCase(),
      delivered: Boolean(result.emailResult?.delivered),
      warning: result.emailResult?.warning,
      acceptUrl: result.acceptUrl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      onClick={closeAndReset}
    >
      <div
        className="w-full max-w-[440px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-surface border border-border-hairline rounded-card shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-control bg-primary-wash text-primary flex items-center justify-center shrink-0">
              <UserPlus className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </span>
            <div>
              <h2 id="invite-modal-title" className="text-[16px] font-semibold text-ink">
                Inviter un utilisateur
              </h2>
              <p className="text-[13px] text-ink-secondary">
                Un lien d’activation sécurisé sera envoyé par e-mail.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAndReset}
            aria-label="Fermer"
            className="w-10 h-10 rounded-control bg-surface-subtle border border-border-hairline inline-flex items-center justify-center text-ink hover:bg-surface-muted active:scale-95 transition-all shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

        {sentResult ? (
          <div className="p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex flex-col gap-1">
                <h3 className="text-[15px] font-bold text-ink">
                  {sentResult.delivered
                    ? 'E-mail d’invitation envoyé !'
                    : 'Compte invité créé'}
                </h3>
                <p className="text-[13px] text-ink-secondary leading-snug">
                  {sentResult.delivered ? (
                    <>
                      L&apos;invitation a bien été envoyée via Resend à{' '}
                      <strong className="text-ink">{sentResult.email}</strong>.
                    </>
                  ) : (
                    <>
                      {sentResult.warning ||
                        `Le compte invité est prêt pour ${sentResult.email}. Vous pouvez partager directement le lien d'activation ci-dessous :`}
                    </>
                  )}
                </p>
              </div>
            </div>

            {sentResult.acceptUrl && (
              <div className="rounded-control bg-surface-subtle border border-border-hairline p-3 flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
                  Lien d&apos;activation sécurisé (7 jours)
                </span>
                <p className="font-mono text-[11px] text-ink break-all line-clamp-2">
                  {sentResult.acceptUrl}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(sentResult.acceptUrl!);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="h-8 px-3 rounded-control bg-surface border border-border-strong text-[12px] font-semibold text-ink hover:bg-surface-muted inline-flex items-center gap-1.5"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-success" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-ink-secondary" />
                        <span>Copier le lien</span>
                      </>
                    )}
                  </button>
                  <a
                    href={sentResult.acceptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-8 px-3 rounded-control text-[12px] font-semibold text-primary hover:bg-primary-wash/60 inline-flex items-center gap-1"
                  >
                    <span>Ouvrir</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={closeAndReset}
                className="h-10 px-5 rounded-control bg-primary text-white text-[13px] font-semibold hover:bg-primary-hover"
              >
                Terminer
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="invite-name" className="text-[12px] font-semibold text-ink">
              Nom complet
            </label>
            <input
              id="invite-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Ex. : Amélie Bernard"
              className="w-full h-10 px-3 rounded-control bg-surface border border-border-strong text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="invite-email" className="text-[12px] font-semibold text-ink">
              Adresse e-mail
            </label>
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder="amelie.bernard@entreprise.fr"
              className="w-full h-10 px-3 rounded-control bg-surface border border-border-strong text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="invite-role" className="text-[12px] font-semibold text-ink">
                Rôle attribué
              </label>
              <SelectMenu
                id="invite-role"
                ariaLabel="Rôle attribué"
                value={roleId}
                onChange={(val) => setRoleId(val)}
                openUp
                buttonClassName="bg-surface border-border-strong font-medium"
                options={roles
                  .filter((r) => !r.isSystem)
                  .map((r) => ({ value: r.id, label: r.name }))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="invite-plan" className="text-[12px] font-semibold text-ink">
                Plan
              </label>
              <SelectMenu
                id="invite-plan"
                ariaLabel="Plan"
                value={plan}
                onChange={(val) => setPlan(val as UserPlan)}
                openUp
                align="right"
                buttonClassName="bg-surface border-border-strong font-medium"
                options={[
                  { value: 'Free', label: 'Free' },
                  { value: 'Pro', label: 'Pro' },
                  { value: 'Team', label: 'Team' },
                ]}
              />
            </div>
          </div>

          {error && (
            <p className="text-[13px] font-medium text-danger bg-danger-container px-3 py-2 rounded-control">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={closeAndReset}
              disabled={submitting}
              className="min-h-[42px] px-3 sm:px-4 rounded-control bg-surface border border-border-strong text-[13px] sm:text-[14px] font-semibold text-ink hover:bg-surface-subtle transition-colors disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] px-3 sm:px-4 rounded-control bg-primary text-on-primary text-[13px] sm:text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {submitting ? (
                <span>Envoi…</span>
              ) : (
                <>
                  <span className="sm:hidden">Inviter</span>
                  <span className="hidden sm:inline">Envoyer l’invitation</span>
                </>
              )}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
