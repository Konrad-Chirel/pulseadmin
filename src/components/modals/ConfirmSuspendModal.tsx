'use client';

import React, { useState } from 'react';
import { AlertTriangle, LockOpen } from 'lucide-react';
import type { PlatformUser } from '@/types/pulseadmin';

interface ConfirmSuspendModalProps {
  user: PlatformUser | null;
  onClose: () => void;
  onConfirm: (userId: string, reason: string) => void;
}

export function ConfirmSuspendModal({ user, onClose, onConfirm }: ConfirmSuspendModalProps) {
  const [reason, setReason] = useState('');

  if (!user) return null;

  const isSuspended = user.status === 'Suspendu';

  const handleConfirm = () => {
    onConfirm(user.id, reason);
    setReason('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-surface border border-border-hairline rounded-card p-5 sm:p-6 shadow-elevated flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-center icon + centered title & helper text (validated Stitch layout) */}
        <div className="flex flex-col items-center text-center gap-3">
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
              isSuspended
                ? 'bg-success-container text-on-success-container'
                : 'bg-danger-container text-danger'
            }`}
          >
            {isSuspended ? (
              <LockOpen className="w-5 h-5" strokeWidth={1.75} />
            ) : (
              <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
            )}
          </span>

          <div className="flex flex-col gap-1.5">
            <h2
              id="confirm-modal-title"
              className="text-[18px] font-bold text-ink tracking-[-0.015em]"
            >
              {isSuspended
                ? `Réactiver le compte de ${user.name} ?`
                : `Désactiver le compte de ${user.name} ?`}
            </h2>
            <p className="text-[13px] leading-[19px] text-ink-secondary">
              {isSuspended
                ? "L'utilisateur pourra immédiatement se reconnecter et retrouver son espace Nova Learn."
                : "L'utilisateur ne pourra plus se connecter. Vous pourrez réactiver le compte à tout moment."}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="suspend-reason" className="text-[12px] font-semibold text-ink">
            Motif (visible dans le journal)
          </label>
          <textarea
            id="suspend-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isSuspended
                ? 'Ex. : Paiement régularisé, demande support…'
                : "Ex. : Demande de l'utilisateur, paiement expiré…"
            }
            className="w-full p-3 rounded-control bg-surface-subtle border border-border-strong text-[13px] text-ink placeholder:text-ink-muted focus:bg-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
          />
        </div>

        {/* Equal 50/50 buttons */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-3 sm:px-4 rounded-control bg-surface border border-border-strong text-[13px] sm:text-[14px] font-semibold text-ink hover:bg-surface-subtle transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`min-h-[42px] px-3 sm:px-4 rounded-control text-[13px] sm:text-[14px] font-semibold text-white active:scale-[0.98] transition-all ${
              isSuspended
                ? 'bg-success hover:bg-success/90'
                : 'bg-danger hover:bg-danger/90'
            }`}
          >
            <span className="sm:hidden">{isSuspended ? 'Réactiver' : 'Désactiver'}</span>
            <span className="hidden sm:inline">
              {isSuspended ? 'Réactiver le compte' : 'Désactiver le compte'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
