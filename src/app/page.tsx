'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CreditCard,
  Download,
  Eye,
  Lock,
  LockOpen,
  Mail,
  Repeat,
  Shield,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { DualAxisChart } from '@/components/dashboard/DualAxisChart';
import { UserProfileDrawer } from '@/components/users/UserProfileDrawer';
import { ConfirmSuspendModal } from '@/components/modals/ConfirmSuspendModal';
import { RoleBadge, StatusBadge, formatFrNumber } from '@/components/ui/Badges';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { PERIOD_METRICS } from '@/data/seedData';
import type { LogCategory, PlatformUser } from '@/types/pulseadmin';

function logCategoryVisual(cat: LogCategory) {
  switch (cat) {
    case 'Rôles':
      return { icon: UserCheck, bg: 'bg-primary-wash text-on-primary-wash' };
    case 'Facturation':
      return { icon: CreditCard, bg: 'bg-success-container text-on-success-container' };
    case 'Sécurité':
      return { icon: Shield, bg: 'bg-danger-container text-on-danger-container' };
    case 'Comptes':
      return { icon: Mail, bg: 'bg-warning-container text-on-warning-container' };
    default:
      return { icon: UserCheck, bg: 'bg-surface-muted text-ink-secondary' };
  }
}

export default function DashboardPage() {
  const {
    users,
    logs,
    settings,
    totalUsersDisplayCount,
    toggleUserLock,
    exportUsersCsv,
  } = usePulseAdmin();

  const [period, setPeriod] = useState<'7j' | '30j' | '90j'>('30j');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [confirmUser, setConfirmUser] = useState<PlatformUser | null>(null);
  const [activeKpiIndex, setActiveKpiIndex] = useState(0);
  const kpiRailRef = useRef<HTMLDivElement>(null);

  const handleKpiScroll = () => {
    const el = kpiRailRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    if (!firstCard) return;
    const step = firstCard.offsetWidth + 12;
    const idx = Math.round(el.scrollLeft / step);
    setActiveKpiIndex(Math.max(0, Math.min(3, idx)));
  };

  const metrics = PERIOD_METRICS[period];
  const pendingCount = users.filter((u) => u.status === 'En attente').length;
  const recentUsers = users.slice(0, 5);
  const recentLogs = logs.slice(0, 4);
  const drawerUser = selectedUserId ? users.find((u) => u.id === selectedUserId) ?? null : null;

  return (
    <AppShell breadcrumbs={["Vue d'ensemble"]} showTopInviteButton>
      {/* Header + 7j/30j/90j + Exporter */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
            Vue d&apos;ensemble
          </h1>
          <p className="text-[14px] font-medium text-ink-secondary">
            Bonjour Konrad — suivi matinal de {settings.productName} au{' '}
            <span className="font-mono text-[13px] text-ink tabular-nums">10/12/2026</span>.
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-start gap-2.5 w-full sm:w-auto">
          <div
            role="group"
            aria-label="Période d'analyse"
            className="inline-flex items-center p-1 rounded-control bg-surface-muted"
          >
            {(['7j', '30j', '90j'] as const).map((p) => {
              const active = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 min-h-[34px] rounded-badge text-[13px] transition-colors ${
                    active
                      ? 'bg-surface border border-border-hairline font-semibold text-ink shadow-card'
                      : 'text-ink-secondary hover:text-ink font-medium'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => exportUsersCsv()}
            className="inline-flex items-center justify-center gap-2 h-10 px-3.5 sm:px-[18px] rounded-control bg-surface text-ink text-[13px] sm:text-[14px] font-semibold border border-border-strong hover:bg-surface-subtle hover:border-border-hover active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          >
            <Download className="w-4 h-4 text-ink-secondary" strokeWidth={1.6} />
            <span>Exporter</span>
          </button>
        </div>
      </section>

      {/* KPI Grid: 4 cols desktop, 2x2 tablet, near full-width snap carousel on mobile */}
      <section aria-label="Indicateurs clés" className="flex flex-col gap-2.5">
        <div
          ref={kpiRailRef}
          onScroll={handleKpiScroll}
          className="-mx-4 px-4 scroll-px-4 flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 pb-0.5 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-5"
        >
          {/* KPI 1 */}
          <article className="w-[calc(100vw-2.5rem)] shrink-0 snap-center md:w-auto md:shrink bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <Users className="w-4 h-4 text-ink-secondary shrink-0" strokeWidth={1.5} />
              <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-success-container text-on-success-container text-[12px] font-semibold tabular-nums whitespace-nowrap shrink-0">
                {metrics.activeDelta}
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <h2 className="text-[12px] font-semibold text-ink-secondary whitespace-nowrap">
                Utilisateurs actifs
              </h2>
              <p className="text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                {formatFrNumber(totalUsersDisplayCount)}
              </p>
              <span className="text-[13px] font-medium text-ink-secondary">{metrics.activeSub}</span>
            </div>
          </article>

          {/* KPI 2 */}
          <article className="w-[calc(100vw-2.5rem)] shrink-0 snap-center md:w-auto md:shrink bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <CreditCard className="w-4 h-4 text-ink-secondary shrink-0" strokeWidth={1.5} />
              <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-success-container text-on-success-container text-[12px] font-semibold tabular-nums whitespace-nowrap shrink-0">
                {metrics.mrrDelta}
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <h2 className="text-[12px] font-semibold text-ink-secondary whitespace-nowrap">
                Revenu mensuel (MRR)
              </h2>
              <p className="text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                {metrics.mrr}
              </p>
              <span className="text-[13px] font-medium text-ink-secondary">{metrics.mrrSub}</span>
            </div>
          </article>

          {/* KPI 3 */}
          <article className="w-[calc(100vw-2.5rem)] shrink-0 snap-center md:w-auto md:shrink bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <UserPlus className="w-4 h-4 text-ink-secondary shrink-0" strokeWidth={1.5} />
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash text-[12px] font-semibold whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-tangerine" aria-hidden="true" />
                <span>Nouveau</span>
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <h2 className="text-[12px] font-semibold text-ink-secondary whitespace-nowrap">
                Nouveaux inscrits
              </h2>
              <p className="text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                {metrics.signups}
              </p>
              <Link
                href="/utilisateurs?statut=En%20attente"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline w-fit"
              >
                <span>{pendingCount} en attente →</span>
              </Link>
            </div>
          </article>

          {/* KPI 4 */}
          <article className="w-[calc(100vw-2.5rem)] shrink-0 snap-center md:w-auto md:shrink bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <Repeat className="w-4 h-4 text-ink-secondary shrink-0" strokeWidth={1.5} />
              <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary text-[12px] font-semibold tabular-nums whitespace-nowrap shrink-0">
                {metrics.retentionDelta}
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <h2 className="text-[12px] font-semibold text-ink-secondary whitespace-nowrap">
                Taux de rétention
              </h2>
              <p className="text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                {metrics.retention}
              </p>
              <span className="text-[13px] font-medium text-ink-secondary">
                {metrics.retentionSub}
              </span>
            </div>
          </article>
        </div>

        {/* Mobile Carousel Dots */}
        <div className="md:hidden flex items-center justify-center gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3].map((dotIdx) => (
            <span
              key={dotIdx}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                activeKpiIndex === dotIdx ? 'w-5 bg-primary' : 'w-1.5 bg-border-strong'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Middle Row: Dual-Axis Chart (2/3) + Activity Log (1/3) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <DualAxisChart points={metrics.chart} subtitle={metrics.subtitle} />

        {/* Compact Activity Log Card */}
        <article className="bg-surface border border-border-hairline rounded-card p-5 md:p-6 shadow-card flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-ink">Journal d&apos;activité</h2>
              <span className="text-[12px] font-semibold text-ink-secondary">Aujourd&apos;hui</span>
            </header>

            <ul className="flex flex-col divide-y divide-border-hairline">
              {recentLogs.map((log) => {
                const visual = logCategoryVisual(log.category);
                const Icon = visual.icon;
                return (
                  <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href="/journal"
                      className="flex items-start gap-3 rounded-badge hover:bg-surface-subtle/70 px-1.5 py-1 -mx-1.5 -my-1 transition-colors"
                    >
                      <span
                        className={`w-7 h-7 rounded-badge flex items-center justify-center shrink-0 mt-0.5 ${visual.bg}`}
                      >
                        <Icon className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </span>
                      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-[13px] leading-[18px] text-ink">
                            <strong className="font-semibold">{log.actorName}</strong>{' '}
                            <span className="text-ink-secondary">{log.verb}</span>{' '}
                            <strong className="font-semibold">{log.targetName}</strong>
                          </p>
                          <span className="font-mono text-[11px] text-ink-secondary tabular-nums shrink-0">
                            {log.exactTime}
                          </span>
                        </div>
                        <span className="text-[12px] text-ink-muted truncate">
                          {log.relativeTime} · {log.category}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <footer className="pt-3 border-t border-border-hairline">
            <Link
              href="/journal"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
            >
              <span>Voir tout le journal</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </Link>
          </footer>
        </article>
      </section>

      {/* Recent Users Section (Uniform Lock/Unlock Padlock + Eye Actions) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Utilisateurs récents</h2>
            <p className="text-[13px] font-medium text-ink-secondary">
              Derniers comptes créés ou modifiés sur {settings.productName}
            </p>
          </div>
          <Link
            href="/utilisateurs"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline w-fit"
          >
            <span>Voir tous les utilisateurs →</span>
          </Link>
        </div>

        {/* Desktop & Tablet Table */}
        <div className="hidden md:block bg-surface border border-border-hairline rounded-card overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-border-hairline">
                  <th className="py-3 px-4 text-[12px] font-semibold text-ink-secondary">
                    Utilisateur
                  </th>
                  <th className="py-3 px-4 text-[12px] font-semibold text-ink-secondary hidden lg:table-cell">
                    E-mail
                  </th>
                  <th className="py-3 px-4 text-[12px] font-semibold text-ink-secondary">Statut</th>
                  <th className="py-3 px-4 text-[12px] font-semibold text-ink-secondary">Rôle</th>
                  <th className="py-3 px-4 text-[12px] font-semibold text-ink-secondary hidden lg:table-cell">
                    Inscription
                  </th>
                  <th className="py-3 px-4 text-[12px] font-semibold text-ink-secondary text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline">
                {recentUsers.map((user) => {
                  const suspended = user.status === 'Suspendu';
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-surface-subtle transition-colors duration-150"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-8 h-8 rounded-full text-[12px] font-semibold flex items-center justify-center shrink-0 ${
                              user.roleId === 'admin'
                                ? 'bg-primary-wash text-on-primary-wash'
                                : 'bg-surface-muted text-ink-secondary'
                            }`}
                          >
                            {user.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-ink truncate">
                              {user.name}
                            </p>
                            <p className="text-[12px] text-ink-secondary truncate lg:hidden">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 hidden lg:table-cell text-[13px] text-ink-secondary">
                        {user.email}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={user.status} />
                      </td>
                      <td className="py-3 px-4">
                        <RoleBadge roleLabel={user.roleLabel} />
                      </td>
                      <td className="py-3 px-4 hidden lg:table-cell font-mono text-[12px] text-ink-secondary tabular-nums">
                        {user.registeredAt}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmUser(user)}
                            title={suspended ? 'Débloquer le compte' : 'Bloquer le compte'}
                            aria-label={
                              suspended
                                ? `Débloquer le compte de ${user.name}`
                                : `Bloquer le compte de ${user.name}`
                            }
                            className={`inline-flex items-center justify-center w-[34px] h-[34px] rounded-[8px] border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                              suspended
                                ? 'bg-success-container border-success/30 text-success hover:bg-success hover:text-white'
                                : 'bg-danger-container border-border-danger text-danger hover:bg-danger hover:text-white'
                            }`}
                          >
                            {suspended ? (
                              <LockOpen className="w-4 h-4" strokeWidth={1.6} />
                            ) : (
                              <Lock className="w-4 h-4" strokeWidth={1.6} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedUserId(user.id)}
                            title="Voir le profil"
                            aria-label={`Voir le profil de ${user.name}`}
                            className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-[8px] bg-surface border border-border-hairline text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Eye className="w-4 h-4" strokeWidth={1.6} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Stacked Cards (<768px) */}
        <div className="md:hidden flex flex-col gap-3">
          {recentUsers.map((user) => {
            const suspended = user.status === 'Suspendu';
            return (
              <div
                key={user.id}
                className="bg-surface border border-border-hairline rounded-card p-3.5 shadow-card flex items-center justify-between gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className="flex items-start gap-3 min-w-0 flex-1 text-left"
                >
                  <span className="w-9 h-9 rounded-full bg-primary-wash text-on-primary-wash text-[12px] font-semibold flex items-center justify-center shrink-0">
                    {user.initials}
                  </span>
                  <div className="min-w-0 flex flex-col gap-1">
                    <p className="text-[14px] font-semibold text-ink truncate">{user.name}</p>
                    <p className="text-[12px] text-ink-secondary truncate">{user.email}</p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <StatusBadge status={user.status} />
                      <RoleBadge roleLabel={user.roleLabel} />
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmUser(user)}
                    aria-label={suspended ? 'Débloquer le compte' : 'Bloquer le compte'}
                    className={`w-10 h-10 rounded-control border inline-flex items-center justify-center active:scale-95 transition-all ${
                      suspended
                        ? 'bg-success-container border-success/30 text-success'
                        : 'bg-danger-container border-border-danger text-danger'
                    }`}
                  >
                    {suspended ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(user.id)}
                    aria-label="Voir le profil"
                    className="w-10 h-10 rounded-control border border-border-hairline bg-surface text-ink-secondary active:bg-surface-muted inline-flex items-center justify-center transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <UserProfileDrawer
        user={drawerUser}
        onClose={() => setSelectedUserId(null)}
        onRequestToggleLock={(u) => setConfirmUser(u)}
      />

      <ConfirmSuspendModal
        user={confirmUser}
        onClose={() => setConfirmUser(null)}
        onConfirm={(id, reason) => toggleUserLock(id, reason)}
      />
    </AppShell>
  );
}
