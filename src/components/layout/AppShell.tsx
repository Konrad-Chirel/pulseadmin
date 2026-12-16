'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { formatFrNumber } from '@/components/ui/Badges';
import { InviteUserModal } from '@/components/modals/InviteUserModal';
import { CommandPalette } from '@/components/modals/CommandPalette';
import { DashboardShellSkeleton } from '@/components/ui/PageSkeletons';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface AppShellProps {
  breadcrumbs: string[];
  showTopInviteButton?: boolean;
  children: React.ReactNode;
}

const SETTINGS_SUB_ITEMS = [
  { label: 'Général', href: '/parametres/general' },
  { label: 'Inscriptions & accès', href: '/parametres/inscriptions' },
  { label: 'Sécurité', href: '/parametres/securite' },
  { label: 'Notifications', href: '/parametres/notifications' },
];

export function AppShell({
  breadcrumbs,
  showTopInviteButton = false,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    hydrated,
    isAuthenticated,
    hasBackofficeAccess,
    isSuperAdmin,
    permissions,
    admin,
    settings,
    logs,
    alerts,
    notifAllRead,
    markAllNotificationsRead,
    toasts,
    dismissToast,
    resolveAlert,
    updateSettings,
    setInviteModalOpen,
    setCommandOpen,
    logout,
    totalUsersDisplayCount,
  } = usePulseAdmin();

  const isSettingsPath = pathname.startsWith('/parametres');
  const [settingsExpanded, setSettingsExpanded] = useState(isSettingsPath);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<'all' | 'alerts'>('all');

  useEffect(() => {
    if (isSettingsPath) setSettingsExpanded(true);
  }, [isSettingsPath]);

  useEffect(() => {
    if (!notifOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen]);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace('/connexion');
      return;
    }
    if (!hasBackofficeAccess) {
      router.replace('/espace-membre');
    }
  }, [hydrated, isAuthenticated, hasBackofficeAccess, router]);

  const activeAlerts = alerts.filter((a) => !a.resolved);
  const recentNotifLogs = logs
    .filter((l) => {
      if (l.category === 'Sécurité') return false;
      if (!settings.notifications.inAppRoleChanges && l.category === 'Rôles') return false;
      return true;
    })
    .slice(0, 3);
  const unreadNotifCount = activeAlerts.length + (notifAllRead ? 0 : recentNotifLogs.length);

  const handleLogout = async () => {
    await logout();
    router.push('/connexion');
  };

  const canInvite = isSuperAdmin || permissions.toggle_user_status;
  const showMobileFab = canInvite && (pathname === '/dashboard' || pathname === '/utilisateurs');
  const isReadOnlySection =
    (isSettingsPath && !isSuperAdmin && !permissions.edit_settings) ||
    (pathname === '/roles' && !isSuperAdmin);

  if (!hydrated || !isAuthenticated || !hasBackofficeAccess) {
    return <DashboardShellSkeleton pathname={pathname} />;
  }

  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-background text-ink">
      {/* Left Sidebar: 252px desktop, 72px tablet icon rail (hidden on mobile — bottom bar is the sole mobile nav) */}
      <aside className="hidden md:flex md:sticky md:top-0 md:h-dvh md:w-[72px] lg:w-[252px] bg-surface border-r border-border-hairline flex-col justify-between shrink-0">
        <div className="flex flex-col gap-6 p-4 lg:p-6 overflow-y-auto overscroll-contain">
          {/* Brand Logo */}
          <div className="flex items-center justify-center lg:justify-between">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <span className="w-8 h-8 rounded-badge bg-primary flex items-center justify-center shrink-0">
                <svg
                  width="18"
                  height="18"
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
              <span className="text-[16px] font-bold tracking-[-0.015em] text-ink md:hidden lg:inline">
                PulseAdmin
              </span>
            </Link>
          </div>

          {/* Navigation */}
          <nav aria-label="Navigation principale" className="flex flex-col gap-6">
            {/* Group: Pilotage */}
            <div className="flex flex-col gap-1">
              <span className="px-3 pb-1 text-[12px] font-semibold text-ink-muted md:hidden lg:block">
                Pilotage
              </span>

              <Link
                href="/dashboard"
                title="Vue d'ensemble"
                aria-current={pathname === '/dashboard' ? 'page' : undefined}
                className={`flex items-center justify-between md:justify-center lg:justify-between px-3 py-2 min-h-[44px] md:min-h-[40px] rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                  pathname === '/dashboard'
                    ? 'bg-primary-wash text-on-primary-wash font-semibold'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium'
                }`}
              >
                <span className="flex items-center gap-3">
                  <LayoutDashboard className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
                  <span className="text-[14px] md:hidden lg:inline">Vue d&apos;ensemble</span>
                </span>
              </Link>

              <Link
                href="/utilisateurs"
                title="Utilisateurs"
                aria-current={pathname === '/utilisateurs' ? 'page' : undefined}
                className={`flex items-center justify-between md:justify-center lg:justify-between px-3 py-2 min-h-[44px] md:min-h-[40px] rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                  pathname === '/utilisateurs'
                    ? 'bg-primary-wash text-on-primary-wash font-semibold'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Users className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
                  <span className="text-[14px] md:hidden lg:inline">Utilisateurs</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-badge text-[12px] font-semibold tabular-nums md:hidden lg:inline-flex ${
                    pathname === '/utilisateurs'
                      ? 'bg-surface text-on-primary-wash border border-border-hairline'
                      : 'bg-surface-muted text-ink-secondary'
                  }`}
                >
                  {formatFrNumber(totalUsersDisplayCount)}
                </span>
              </Link>

              <Link
                href="/journal"
                title="Journal d'activité"
                aria-current={pathname === '/journal' ? 'page' : undefined}
                className={`flex items-center justify-between md:justify-center lg:justify-between px-3 py-2 min-h-[44px] md:min-h-[40px] rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                  pathname === '/journal'
                    ? 'bg-primary-wash text-on-primary-wash font-semibold'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Activity className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
                  <span className="text-[14px] md:hidden lg:inline">Journal d&apos;activité</span>
                </span>
              </Link>
            </div>

            {/* Group: Plateforme */}
            <div className="flex flex-col gap-1">
              <span className="px-3 pb-1 text-[12px] font-semibold text-ink-muted md:hidden lg:block">
                Plateforme
              </span>

              <Link
                href="/roles"
                title="Rôles & permissions"
                aria-current={pathname === '/roles' ? 'page' : undefined}
                className={`flex items-center justify-between md:justify-center lg:justify-between px-3 py-2 min-h-[44px] md:min-h-[40px] rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                  pathname === '/roles'
                    ? 'bg-primary-wash text-on-primary-wash font-semibold'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium'
                }`}
              >
                <span className="flex items-center gap-3">
                  <ShieldCheck className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
                  <span className="text-[14px] md:hidden lg:inline">Rôles &amp; permissions</span>
                </span>
              </Link>

              {/* Paramètres Collapsible Accordion (user-validated design) */}
              <div className="flex flex-col">
                <button
                  type="button"
                  title="Paramètres"
                  aria-expanded={settingsExpanded}
                  onClick={() => {
                    if (typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1024) {
                      router.push('/parametres/general');
                      return;
                    }
                    setSettingsExpanded((prev) => !prev);
                  }}
                  className={`flex items-center justify-between md:justify-center lg:justify-between px-3 py-2 min-h-[44px] md:min-h-[40px] rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                    isSettingsPath
                      ? 'text-ink font-semibold bg-surface-subtle'
                      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Settings className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
                    <span className="text-[14px] md:hidden lg:inline">Paramètres</span>
                  </span>
                  <span className="md:hidden lg:inline text-ink-muted">
                    {settingsExpanded ? (
                      <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </span>
                </button>

                {settingsExpanded && (
                  <div className="mt-1 ml-5 pl-3 border-l border-border-hairline flex flex-col gap-0.5 md:hidden lg:flex">
                    {SETTINGS_SUB_ITEMS.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`px-3 py-1.5 rounded-control text-[13px] transition-colors ${
                            active
                              ? 'bg-primary-wash text-on-primary-wash font-semibold'
                              : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium'
                          }`}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </nav>
        </div>

        {/* Sidebar Footer: Admin Profile */}
        <div className="p-4 lg:p-5 border-t border-border-hairline">
          <div className="flex items-center justify-between md:justify-center lg:justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-primary-wash text-on-primary-wash text-[12px] font-semibold flex items-center justify-center shrink-0">
                {admin.initials}
              </span>
              <div className="flex flex-col min-w-0 md:hidden lg:flex">
                <span className="text-[13px] font-semibold text-ink truncate">{admin.name}</span>
                <span className="text-[12px] font-medium text-ink-secondary truncate">
                  {admin.role}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="md:hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-control text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <LogOut className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-0">
        {/* Sticky Top Bar (64px + safe-area top) */}
        <header className="sticky top-0 z-30 min-h-[64px] pt-[env(safe-area-inset-top)] bg-surface border-b border-border-hairline px-4 md:px-8 flex items-center justify-between gap-3 md:gap-4">
          {/* Left: Compact Brand Icon (mobile) + Breadcrumb */}
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <Link
              href="/dashboard"
              aria-label="PulseAdmin — Accueil"
              className="md:hidden w-7 h-7 rounded-badge bg-primary flex items-center justify-center shrink-0"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </Link>
            <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 min-w-0">
              <span className="text-[13px] font-medium text-ink-secondary hidden lg:inline whitespace-nowrap">
                {settings.productName}
              </span>
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={crumb}>
                    <span
                      className="text-[13px] text-ink-muted hidden lg:inline"
                      aria-hidden="true"
                    >
                      /
                    </span>
                    <span
                      className={`text-[14px] truncate ${
                        isLast ? 'font-semibold text-ink' : 'font-medium text-ink-secondary hidden lg:inline whitespace-nowrap'
                      }`}
                    >
                      {crumb}
                    </span>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {/* Center: Global Search Button (opens ⌘K palette) */}
          <div className="hidden md:flex items-center flex-1 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="relative w-full h-10 pl-10 pr-14 rounded-control bg-surface-subtle border border-border-hairline text-left text-[13px] font-medium text-ink-secondary hover:border-border-hover hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Search
                className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <span className="truncate block">
                Rechercher un utilisateur, un e-mail, une action…
              </span>
              <kbd className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-badge bg-surface border border-border-hairline font-mono text-[11px] text-ink-secondary">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Mobile search + Notifications + Mobile Logout + optional Primary CTA */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0 relative">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Rechercher"
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-control text-ink-secondary hover:bg-surface-muted active:scale-95 transition-all"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Notifications"
                title="Notifications"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-control text-ink-secondary hover:bg-surface-muted hover:text-ink active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={1.6} />
                {unreadNotifCount > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent-tangerine text-white text-[10px] font-bold leading-none tabular-nums inline-flex items-center justify-center ring-2 ring-surface"
                    aria-label={`${unreadNotifCount} notifications non lues`}
                  >
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-black/25 dark:bg-black/50 sm:bg-transparent dark:sm:bg-transparent"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="animate-toast-in fixed inset-x-3 top-[calc(4.35rem+env(safe-area-inset-top))] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2.5 sm:w-[380px] bg-surface border border-border-hairline rounded-card shadow-elevated z-50 overflow-hidden">
                    {/* Popover Header */}
                    <div className="px-4 pt-3.5 pb-2.5 border-b border-border-hairline flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[14px] font-bold text-ink">Notifications</span>
                          <span
                            className={`px-2 py-0.5 rounded-badge text-[11px] font-semibold tabular-nums ${
                              activeAlerts.length > 0
                                ? 'bg-warning-container text-on-warning-container'
                                : 'bg-primary-wash text-on-primary-wash'
                            }`}
                          >
                            {activeAlerts.length > 0
                              ? `${activeAlerts.length} alerte${activeAlerts.length > 1 ? 's' : ''}`
                              : notifAllRead
                                ? 'À jour'
                                : '3 nouvelles'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink-secondary hover:text-primary transition-colors"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Tout lire</span>
                        </button>
                      </div>

                      {/* Mini Filter Tabs */}
                      <div className="flex items-center gap-1 p-0.5 rounded-[8px] bg-surface-muted w-fit">
                        <button
                          type="button"
                          onClick={() => setNotifTab('all')}
                          className={`px-2.5 py-1 rounded-[6px] text-[12px] transition-colors ${
                            notifTab === 'all'
                              ? 'bg-surface text-ink font-semibold shadow-card'
                              : 'text-ink-secondary hover:text-ink font-medium'
                          }`}
                        >
                          Toutes
                        </button>
                        <button
                          type="button"
                          onClick={() => setNotifTab('alerts')}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-[12px] transition-colors ${
                            notifTab === 'alerts'
                              ? 'bg-surface text-ink font-semibold shadow-card'
                              : 'text-ink-secondary hover:text-ink font-medium'
                          }`}
                        >
                          {activeAlerts.length > 0 && (
                            <span className="w-1.5 h-1.5 rounded-full bg-accent-tangerine" />
                          )}
                          <span>Sécurité ({activeAlerts.length})</span>
                        </button>
                      </div>
                    </div>

                    {/* Notifications List */}
                    <div className="max-h-[340px] overflow-y-auto divide-y divide-border-hairline">
                      {/* Active Security Alerts with Direct 1-Click Actions */}
                      {activeAlerts.map((al) => (
                        <div
                          key={al.id}
                          className="p-3.5 bg-warning-container/45 dark:bg-warning-container/30 flex items-start gap-3"
                        >
                          <span className="w-8 h-8 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center shrink-0 mt-0.5">
                            <ShieldAlert className="w-4 h-4" strokeWidth={1.75} />
                          </span>
                          <div className="flex-1 min-w-0 flex flex-col gap-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[13px] font-semibold text-ink leading-snug">
                                  {al.title}
                                </p>
                                <p className="text-[12px] text-ink-secondary truncate mt-0.5">
                                  {al.targetEmail} ·{' '}
                                  <span className="font-mono text-[11px]">{al.relativeTime}</span>
                                </p>
                              </div>
                              <span
                                className="w-2 h-2 rounded-full bg-accent-tangerine shrink-0 mt-1.5"
                                aria-hidden="true"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  resolveAlert(al.id, true);
                                  setNotifOpen(false);
                                }}
                                className="h-7 px-2.5 rounded-[7px] bg-danger text-white text-[12px] font-semibold hover:bg-danger/90 inline-flex items-center gap-1.5 transition-colors"
                              >
                                <Lock className="w-3 h-3" strokeWidth={2} />
                                <span>Suspendre</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => resolveAlert(al.id, false)}
                                className="h-7 px-2.5 rounded-[7px] bg-surface border border-border-strong text-[12px] font-semibold text-ink-secondary hover:text-ink hover:bg-surface-subtle transition-colors"
                              >
                                Ignorer
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Recent Activity Items (when "Toutes" tab selected) */}
                      {notifTab === 'all' &&
                        recentNotifLogs.map((log) => (
                            <Link
                              key={log.id}
                              href="/journal"
                              onClick={() => setNotifOpen(false)}
                              className="p-3.5 hover:bg-surface-subtle transition-colors flex items-start gap-3"
                            >
                              <span
                                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                                  log.category === 'Rôles'
                                    ? 'bg-primary-wash text-on-primary-wash'
                                    : log.category === 'Comptes'
                                      ? 'bg-success-container text-on-success-container'
                                      : 'bg-surface-muted text-ink-secondary'
                                }`}
                              >
                                {log.category === 'Rôles' ? (
                                  <UserCheck className="w-4 h-4" strokeWidth={1.6} />
                                ) : (
                                  <Activity className="w-4 h-4" strokeWidth={1.6} />
                                )}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-[13px] leading-snug text-ink">
                                  <strong className="font-semibold">{log.actorName}</strong>{' '}
                                  <span className="text-ink-secondary">{log.verb}</span>{' '}
                                  <strong className="font-semibold">{log.targetName}</strong>
                                </p>
                                <p className="text-[11px] font-mono text-ink-muted mt-1">
                                  {log.relativeTime} · {log.exactTime} · {log.category}
                                </p>
                              </div>
                              {!notifAllRead && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2"
                                  aria-hidden="true"
                                />
                              )}
                            </Link>
                          ))}

                      {notifTab === 'alerts' && activeAlerts.length === 0 && (
                        <div className="py-8 px-4 text-center flex flex-col items-center gap-2">
                          <span className="w-9 h-9 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                          <p className="text-[13px] font-semibold text-ink">Aucune alerte active</p>
                          <p className="text-[12px] text-ink-secondary">
                            Tous les contrôles de sécurité sont au vert.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Popover Footer */}
                    <div className="px-4 py-2.5 bg-surface-subtle border-t border-border-hairline flex items-center justify-between">
                      <Link
                        href="/journal"
                        onClick={() => setNotifOpen(false)}
                        className="text-[12px] font-semibold text-primary hover:underline"
                      >
                        Voir tout le journal →
                      </Link>
                      <Link
                        href="/parametres/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-[12px] font-medium text-ink-secondary hover:text-ink transition-colors"
                      >
                        Préférences
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Mobile top-right Logout button (replaces sidebar drawer footer logout on mobile) */}
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-control bg-surface-subtle border border-border-hairline text-ink-secondary hover:text-danger hover:bg-danger-container/60 active:scale-95 transition-all"
            >
              <LogOut className="w-[17px] h-[17px]" strokeWidth={1.7} />
            </button>

            {showTopInviteButton && canInvite && (
              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
                className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[9px] bg-primary text-on-primary text-[13px] font-semibold tracking-[-0.01em] border border-primary-hover/40 shadow-[0_1px_2px_rgba(30,58,138,0.22),inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-primary-hover hover:shadow-[0_2px_6px_rgba(30,58,138,0.28),inset_0_1px_0_rgba(255,255,255,0.18)] active:bg-primary-pressed active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                <span>Inviter un utilisateur</span>
              </button>
            )}
          </div>
        </header>

        {/* Role Read-Only Notice Banner when an Admin views Super Admin sections */}
        {isReadOnlySection && (
          <div
            role="status"
            className="bg-primary-wash border-b border-primary/15 px-4 md:px-8 py-2.5 flex items-center gap-2 text-[13px] font-medium text-on-primary-wash"
          >
            <Info className="w-4 h-4 text-primary shrink-0" strokeWidth={1.8} />
            <span>
              <strong>Mode consultation ({admin.role})</strong> · Les modifications de cette
              section sont réservées au <strong>Super administrateur</strong>.
            </span>
          </div>
        )}

        {/* Global Live Maintenance Mode Banner */}
        {settings.maintenanceMode && (
          <div
            role="status"
            className="bg-warning-container border-b border-warning/25 px-4 md:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2 text-[13px] font-medium text-on-warning-container min-w-0">
              <Wrench className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              <span>
                <strong>Mode maintenance actif</strong> · Fenêtre prévue :{' '}
                <span className="font-mono text-[12px]">{settings.maintenanceWindow}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                updateSettings({ maintenanceMode: false }, 'Désactivation du mode maintenance')
              }
              className="h-7 px-3 rounded-control bg-surface border border-warning/30 text-[12px] font-semibold text-on-warning-container hover:bg-warning hover:text-white transition-colors shrink-0"
            >
              Désactiver
            </button>
          </div>
        )}

        {/* Mobile Settings Quick Sub-Navigation (<768px) */}
        {isSettingsPath && (
          <nav
            aria-label="Sections des paramètres"
            className="md:hidden bg-surface border-b border-border-hairline px-4 py-2 overflow-x-auto no-scrollbar"
          >
            <div className="flex items-center gap-1.5 w-max">
              {SETTINGS_SUB_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    ref={(el) => {
                      if (active && el) {
                        el.scrollIntoView({ inline: 'center', block: 'nearest' });
                      }
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`px-3 py-1.5 rounded-control text-[13px] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary-wash text-on-primary-wash font-semibold'
                        : 'bg-surface-subtle text-ink-secondary font-medium active:bg-surface-muted'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}

        {/* Main Content */}
        <main className="w-full max-w-[1200px] mx-auto px-4 py-5 md:p-8 flex flex-col gap-5 md:gap-6 flex-1">
          {children}
        </main>
      </div>

      {/* Mobile Floating Action Button (+) on Overview & Users (<768px) */}
      {showMobileFab && (
        <button
          type="button"
          onClick={() => setInviteModalOpen(true)}
          aria-label="Inviter un utilisateur"
          className="md:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-20 w-12 h-12 rounded-full bg-primary text-on-primary shadow-elevated flex items-center justify-center active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5" strokeWidth={2} />
        </button>
      )}

      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 min-h-[64px] pb-[env(safe-area-inset-bottom)] bg-surface border-t border-border-hairline grid grid-cols-5 px-1"
      >
        {[
          { label: 'Accueil', href: '/dashboard', icon: LayoutDashboard, active: pathname === '/dashboard' },
          {
            label: 'Comptes',
            href: '/utilisateurs',
            icon: Users,
            active: pathname === '/utilisateurs',
          },
          { label: 'Journal', href: '/journal', icon: Activity, active: pathname === '/journal' },
          { label: 'Rôles', href: '/roles', icon: ShieldCheck, active: pathname === '/roles' },
          {
            label: 'Réglages',
            href: '/parametres/general',
            icon: Settings,
            active: isSettingsPath,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] ${
                item.active ? 'text-primary font-semibold' : 'text-ink-secondary font-medium'
              }`}
            >
              <Icon className="w-[19px] h-[19px]" strokeWidth={item.active ? 2 : 1.5} />
              <span className="text-[10.5px] leading-none">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Global Modals */}
      <InviteUserModal />
      <CommandPalette />

      {/* Toast Stack (top-center floating pill — never covers table action buttons) */}
      <div
        className="fixed top-[calc(1rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2 w-[calc(100%-1.5rem)] max-w-[440px] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const isDanger = t.tone === 'danger';
          const isSuccess = t.tone === 'success';
          return (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto animate-toast-in w-fit max-w-full bg-[#14161C] dark:bg-[#1B2438] text-white border border-white/15 rounded-2xl sm:rounded-full pl-2.5 pr-3 py-2 shadow-[0_14px_36px_rgba(0,0,0,0.42)] flex items-center gap-2.5 sm:gap-3"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isDanger
                    ? 'bg-[#B4362A]/25 text-[#FCA5A5]'
                    : isSuccess
                      ? 'bg-[#1F7A55]/30 text-[#6EE7B7]'
                      : 'bg-primary/35 text-[#9DB0EE]'
                }`}
                aria-hidden="true"
              >
                {isDanger ? (
                  <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                ) : isSuccess ? (
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                ) : (
                  <Info className="w-3.5 h-3.5" strokeWidth={2} />
                )}
              </span>

              <span className="text-[13px] font-medium text-white leading-snug">
                {t.message}
              </span>

              <div className="flex items-center gap-1.5 shrink-0 pl-1">
                {t.undoLabel && t.onUndo && (
                  <button
                    type="button"
                    onClick={() => {
                      t.onUndo?.();
                      dismissToast(t.id);
                    }}
                    className="h-7 px-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[12px] font-semibold text-white transition-colors"
                  >
                    {t.undoLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Fermer la notification"
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
