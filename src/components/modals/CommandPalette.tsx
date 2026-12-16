'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { StatusBadge } from '@/components/ui/Badges';

const QUICK_ROUTES = [
  { label: "Vue d'ensemble", href: '/dashboard', icon: LayoutDashboard },
  { label: 'Utilisateurs', href: '/utilisateurs', icon: Users },
  { label: "Journal d'activité", href: '/journal', icon: Activity },
  { label: 'Rôles & permissions', href: '/roles', icon: ShieldCheck },
  { label: 'Paramètres · Général', href: '/parametres/general', icon: Settings },
  { label: 'Paramètres · Inscriptions & accès', href: '/parametres/inscriptions', icon: Settings },
  { label: 'Paramètres · Sécurité', href: '/parametres/securite', icon: Settings },
  { label: 'Paramètres · Notifications', href: '/parametres/notifications', icon: Settings },
];

export function CommandPalette() {
  const router = useRouter();
  const { commandOpen, setCommandOpen, users, setInviteModalOpen } = usePulseAdmin();
  const [query, setQuery] = useState('');

  const matchingUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users.slice(0, 4);
    return users
      .filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      .slice(0, 5);
  }, [query, users]);

  const matchingRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_ROUTES;
    return QUICK_ROUTES.filter((r) => r.label.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, setCommandOpen]);

  if (!commandOpen) return null;

  const go = (href: string) => {
    setCommandOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[6vh] sm:pt-[12vh] p-3 sm:p-4 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche rapide"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-[540px] bg-surface border border-border-hairline rounded-card shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-border-hairline">
          <Search className="w-4 h-4 text-ink-secondary shrink-0" strokeWidth={1.5} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un utilisateur, une page ou une action…"
            className="flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            aria-label="Fermer"
            className="w-7 h-7 rounded-badge inline-flex items-center justify-center text-ink-secondary hover:bg-surface-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65dvh] sm:max-h-[380px] overflow-y-auto overscroll-contain p-2 flex flex-col gap-3">
          {/* Quick Action */}
          <div>
            <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
              Action rapide
            </p>
            <button
              type="button"
              onClick={() => {
                setCommandOpen(false);
                setInviteModalOpen(true);
              }}
              className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-control text-left hover:bg-primary-wash/60 transition-colors"
            >
              <span className="flex items-center gap-2.5 text-[13px] font-semibold text-primary">
                <UserPlus className="w-4 h-4" />
                Inviter un nouvel utilisateur
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-primary" />
            </button>
          </div>

          {/* Users */}
          {matchingUsers.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                Utilisateurs
              </p>
              {matchingUsers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => go(`/utilisateurs?user=${u.id}`)}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-control text-left hover:bg-surface-subtle transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-primary-wash text-on-primary-wash text-[11px] font-semibold flex items-center justify-center shrink-0">
                      {u.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-ink truncate">{u.name}</p>
                      <p className="text-[12px] text-ink-secondary truncate">{u.email}</p>
                    </div>
                  </div>
                  <StatusBadge status={u.status} />
                </button>
              ))}
            </div>
          )}

          {/* Navigation */}
          {matchingRoutes.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                Navigation
              </p>
              {matchingRoutes.map((r) => {
                const Icon = r.icon;
                return (
                  <button
                    key={r.href}
                    type="button"
                    onClick={() => go(r.href)}
                    className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-control text-left hover:bg-surface-subtle transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-medium text-ink">
                      <Icon className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
                      {r.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
