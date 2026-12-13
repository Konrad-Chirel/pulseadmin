'use client';

import React from 'react';
import type { LogCategory, UserStatus } from '@/types/pulseadmin';

export function StatusBadge({ status }: { status: UserStatus }) {
  const styles: Record<UserStatus, { wrap: string; dot: string }> = {
    Actif: {
      wrap: 'bg-success-container text-on-success-container',
      dot: 'bg-success',
    },
    Suspendu: {
      wrap: 'bg-danger-container text-on-danger-container',
      dot: 'bg-danger',
    },
    'En attente': {
      wrap: 'bg-warning-container text-on-warning-container',
      dot: 'bg-warning',
    },
    Invité: {
      wrap: 'bg-info-container text-on-info-container',
      dot: 'bg-info',
    },
  };

  const s = styles[status];
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-badge text-[12px] font-semibold leading-4 whitespace-nowrap ${s.wrap}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function RoleBadge({ roleLabel }: { roleLabel: string }) {
  const isElevated = roleLabel === 'Admin' || roleLabel === 'Super admin';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-badge text-[12px] font-semibold leading-4 whitespace-nowrap ${
        isElevated
          ? 'bg-primary-wash text-on-primary-wash'
          : 'bg-surface-muted text-ink-secondary'
      }`}
    >
      {roleLabel}
    </span>
  );
}

export function CategoryBadge({ category }: { category: LogCategory }) {
  const map: Record<LogCategory, string> = {
    Rôles: 'bg-primary-wash text-on-primary-wash',
    Sécurité: 'bg-warning-container text-on-warning-container',
    Comptes: 'bg-surface-muted text-ink-secondary',
    Connexions: 'bg-success-container text-on-success-container',
    Paramètres: 'bg-surface-muted text-ink-secondary',
    Facturation: 'bg-success-container text-on-success-container',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-badge text-[12px] font-semibold leading-4 whitespace-nowrap ${map[category]}`}
    >
      {category}
    </span>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
      } ${
        checked ? 'bg-primary' : 'bg-surface-muted border border-border-strong'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-surface shadow-[0_1px_2px_rgba(20,22,28,0.18)] transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function formatFrNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}
