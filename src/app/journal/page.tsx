'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  LogIn,
  Search,
  Settings,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  ActivityCalendarFilter,
  DEMO_TODAY_ISO,
  formatPeriodLabel,
  matchesDatePeriod,
  type DatePeriodFilter,
} from '@/components/journal/ActivityCalendarFilter';
import { CategoryBadge } from '@/components/ui/Badges';
import { SelectMenu } from '@/components/ui/SelectMenu';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import type { ActivityLog, LogCategory } from '@/types/pulseadmin';

const FILTER_TABS: ('Toutes' | LogCategory)[] = [
  'Toutes',
  'Connexions',
  'Comptes',
  'Rôles',
  'Paramètres',
  'Sécurité',
];

function categoryIconStyle(cat: LogCategory) {
  switch (cat) {
    case 'Rôles':
      return { icon: UserCheck, cls: 'bg-primary-wash text-on-primary-wash' };
    case 'Sécurité':
      return { icon: ShieldAlert, cls: 'bg-warning-container text-on-warning-container' };
    case 'Comptes':
      return { icon: UserX, cls: 'bg-danger-container text-on-danger-container' };
    case 'Connexions':
      return { icon: LogIn, cls: 'bg-success-container text-on-success-container' };
    case 'Paramètres':
      return { icon: Settings, cls: 'bg-surface-muted text-ink-secondary' };
    default:
      return { icon: UserCheck, cls: 'bg-surface-muted text-ink-secondary' };
  }
}

const PAGE_SIZE = 10;

export default function JournalPage() {
  const { logs, alerts, resolveAlert, exportLogsCsv } = usePulseAdmin();

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'Toutes' | LogCategory>('Toutes');
  const [authorFilter, setAuthorFilter] = useState('Tous');
  const [dateFilter, setDateFilter] = useState<DatePeriodFilter>({ mode: 'all' });
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(logs[0]?.id ?? null);
  const timelineTopRef = useRef<HTMLDivElement>(null);

  const authors = useMemo(
    () => Array.from(new Set(logs.map((l) => l.actorName))),
    [logs]
  );

  // Logs filtered by date period + author + search (used for accurate tab counters)
  const periodScopedLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (!matchesDatePeriod(l.dateIso || DEMO_TODAY_ISO, dateFilter)) return false;
      if (authorFilter !== 'Tous' && l.actorName !== authorFilter) return false;
      if (
        q &&
        !`${l.actorName} ${l.verb} ${l.targetName} ${l.subtitle} ${l.reason || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, search, authorFilter, dateFilter]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { Toutes: periodScopedLogs.length };
    for (const l of periodScopedLogs) {
      counts[l.category] = (counts[l.category] || 0) + 1;
    }
    return counts;
  }, [periodScopedLogs]);

  const filteredLogs = useMemo(() => {
    if (activeTab === 'Toutes') return periodScopedLogs;
    return periodScopedLogs.filter((l) => l.category === activeTab);
  }, [periodScopedLogs, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, filteredLogs.length);

  const paginatedLogs = useMemo(
    () => filteredLogs.slice(startIndex, endIndex),
    [filteredLogs, startIndex, endIndex]
  );

  const groupedByDay = useMemo(() => {
    const map = new Map<string, ActivityLog[]>();
    for (const log of paginatedLogs) {
      const arr = map.get(log.dayGroup) ?? [];
      arr.push(log);
      map.set(log.dayGroup, arr);
    }
    return Array.from(map.entries());
  }, [paginatedLogs]);

  const goToPage = (page: number) => {
    const next = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(next);
    timelineTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDateFilterChange = (next: DatePeriodFilter) => {
    setDateFilter(next);
    setCurrentPage(1);
  };

  const activeAlerts = alerts.filter((a) => !a.resolved);

  const liveSummary = useMemo(() => {
    const byCat: Record<LogCategory, number> = {
      Connexions: 0,
      Comptes: 0,
      Rôles: 0,
      Paramètres: 0,
      Sécurité: 0,
      Facturation: 0,
    };
    for (const l of logs) {
      byCat[l.category] = (byCat[l.category] || 0) + 1;
    }
    return {
      total: logs.length,
      rows: [
        { label: 'Connexions' as LogCategory, val: byCat.Connexions },
        { label: 'Comptes' as LogCategory, val: byCat.Comptes },
        { label: 'Rôles' as LogCategory, val: byCat.Rôles },
        { label: 'Paramètres' as LogCategory, val: byCat.Paramètres },
        { label: 'Sécurité' as LogCategory, val: byCat.Sécurité, danger: true },
      ],
    };
  }, [logs]);

  const barHeights = [22, 18, 34, 48, 62, Math.min(76, 40 + logs.length * 2), 40];

  return (
    <AppShell breadcrumbs={["Journal d'activité"]}>
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
            Journal d&apos;activité
          </h1>
          <p className="text-[14px] font-medium text-ink-secondary">
            Toutes les actions effectuées sur la plateforme, en langage clair.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <span className="inline-flex items-center gap-2 h-9 px-3 rounded-badge bg-success-container text-on-success-container text-[12px] font-semibold whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
            <span>En direct</span>
          </span>

          <button
            type="button"
            onClick={() => exportLogsCsv(filteredLogs)}
            className="inline-flex items-center justify-center gap-2 h-10 px-[18px] rounded-control bg-surface text-ink text-[14px] font-semibold border border-border-strong hover:bg-surface-subtle hover:border-border-hover active:scale-[0.98] transition-all"
          >
            <Download className="w-4 h-4 text-ink-secondary" strokeWidth={1.6} />
            <span>Exporter les logs</span>
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section
        aria-label="Filtres du journal"
        className="bg-surface border border-border-hairline rounded-card p-4 shadow-card flex flex-col gap-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Rechercher une action, un utilisateur…"
              className="w-full h-10 pl-9 pr-3 rounded-control bg-surface-subtle border border-border-hairline text-[13px] font-medium text-ink placeholder:text-ink-secondary focus:bg-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <ActivityCalendarFilter
            logs={logs}
            value={dateFilter}
            onChange={handleDateFilterChange}
          />

          <SelectMenu
            ariaLabel="Filtrer par auteur"
            value={authorFilter}
            onChange={(val) => {
              setAuthorFilter(val);
              setCurrentPage(1);
            }}
            align="right"
            className="w-full sm:w-[172px]"
            options={[
              { value: 'Tous', label: 'Auteur : Tous' },
              ...authors.map((a) => ({ value: a, label: a })),
            ]}
          />
        </div>

        {/* Sleek Horizontal Tab Bar with Counters */}
        <div className="flex items-center gap-1 p-1 rounded-control bg-surface-muted/80 border border-border-hairline overflow-x-auto no-scrollbar w-fit max-w-full">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab;
            const count = tabCounts[tab] || 0;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[13px] whitespace-nowrap transition-all ${
                  active
                    ? 'bg-surface border border-border-hairline text-primary font-semibold shadow-card'
                    : 'text-ink-secondary hover:text-ink font-medium'
                }`}
              >
                {tab === 'Sécurité' && count > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
                )}
                <span>{tab}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-[5px] text-[11px] font-semibold tabular-nums ${
                    active ? 'bg-primary-wash text-on-primary-wash' : 'bg-surface/80 text-ink-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Content: Day-grouped Timeline (left) + 24h Summary & Security Alerts (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Day-Separated Timeline Cards */}
        <div ref={timelineTopRef} className="lg:col-span-8 flex flex-col gap-5 scroll-mt-24">
          {dateFilter.mode !== 'all' && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-control bg-primary-wash/60 border border-primary/20">
              <div className="flex items-center gap-2 text-[13px]">
                <Calendar className="w-4 h-4 text-primary shrink-0" strokeWidth={1.7} />
                <span className="font-semibold text-on-primary-wash">
                  Période : {formatPeriodLabel(dateFilter)}
                </span>
                <span className="text-on-primary-wash/75 font-medium tabular-nums">
                  · {filteredLogs.length} action{filteredLogs.length > 1 ? 's' : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDateFilterChange({ mode: 'all' })}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
              >
                <X className="w-3.5 h-3.5" />
                <span>Afficher tout</span>
              </button>
            </div>
          )}

          {groupedByDay.length === 0 ? (
            <div className="bg-surface border border-border-hairline rounded-card p-10 text-center shadow-card flex flex-col items-center gap-2">
              <p className="text-[14px] font-semibold text-ink">Aucune action sur cette période</p>
              <p className="text-[13px] text-ink-secondary">
                Essayez une autre date dans le calendrier ou réinitialisez vos filtres.
              </p>
              {(dateFilter.mode !== 'all' || activeTab !== 'Toutes' || authorFilter !== 'Tous' || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter({ mode: 'all' });
                    setActiveTab('Toutes');
                    setAuthorFilter('Tous');
                    setSearch('');
                  }}
                  className="mt-2 h-9 px-3.5 rounded-control bg-surface-subtle border border-border-strong text-[13px] font-semibold text-ink hover:bg-surface-muted transition-colors"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          ) : (
            <>
              {groupedByDay.map(([dayLabel, dayLogs]) => (
              <section key={dayLabel} className="flex flex-col gap-2.5">
                {/* Day Header OUTSIDE Card on Warm Paper Background */}
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="text-[13px] font-bold text-ink">{dayLabel}</h2>
                  <span className="px-2.5 py-0.5 rounded-badge bg-surface border border-border-hairline text-[12px] font-semibold text-ink-secondary tabular-nums">
                    {dayLogs.length} action{dayLogs.length > 1 ? 's' : ''}
                  </span>
                </div>

                {/* Separate White Card per Day with Vertical Timeline */}
                <div className="bg-surface border border-border-hairline rounded-card shadow-card overflow-hidden">
                  <ul className="divide-y divide-border-hairline">
                    {dayLogs.map((log, idx) => {
                      const isExpanded = expandedId === log.id;
                      const isLast = idx === dayLogs.length - 1;
                      const visual = categoryIconStyle(log.category);
                      const Icon = visual.icon;

                      return (
                        <li key={log.id} className="relative">
                          {/* Subtle vertical timeline line connecting category circles */}
                          {!isLast && (
                            <span
                              className="hidden sm:block absolute left-[35px] top-[52px] bottom-0 w-[1.5px] bg-border-hairline pointer-events-none"
                              aria-hidden="true"
                            />
                          )}

                          <div className="p-4 sm:px-5 sm:py-4 flex flex-col gap-3">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : log.id)}
                              aria-expanded={isExpanded}
                              className="w-full text-left flex items-start justify-between gap-3 group focus-visible:outline-none"
                            >
                              <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                                <span
                                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${visual.cls}`}
                                >
                                  <Icon className="w-4 h-4" strokeWidth={1.6} />
                                </span>

                                <div className="min-w-0 flex-1 flex flex-col gap-1 sm:gap-0.5">
                                  <p className="text-[14px] leading-[20px] text-ink break-words">
                                    <strong className="font-semibold text-ink">
                                      {log.actorName}
                                    </strong>{' '}
                                    <span className="text-ink-secondary font-normal">
                                      {log.verb}
                                    </span>{' '}
                                    <strong className="font-semibold text-ink">
                                      {log.targetName}
                                    </strong>
                                    {log.suffix && (
                                      <>
                                        {' '}
                                        <span className="text-ink-secondary font-normal">
                                          {log.suffix}
                                        </span>
                                      </>
                                    )}
                                  </p>
                                  <span className="text-[12px] text-ink-muted line-clamp-2 sm:truncate">
                                    {log.subtitle}
                                  </span>
                                  {/* Mobile-only compact badge + timestamp row */}
                                  <div className="flex sm:hidden flex-wrap items-center gap-2 pt-1">
                                    <CategoryBadge category={log.category} />
                                    <span className="font-mono text-[11px] text-ink-secondary tabular-nums whitespace-nowrap">
                                      {log.relativeTime} · {log.exactTime}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                                <span className="hidden sm:inline-flex">
                                  <CategoryBadge category={log.category} />
                                </span>
                                <span className="hidden sm:inline font-mono text-[12px] text-ink-secondary tabular-nums whitespace-nowrap">
                                  {log.relativeTime} · {log.exactTime}
                                </span>
                                <span className="text-ink-muted group-hover:text-ink transition-colors">
                                  {isExpanded ? (
                                    <ChevronDown className="w-4 h-4" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4" />
                                  )}
                                </span>
                              </div>
                            </button>

                            {/* Expanded Human-Readable Metadata Strip — Aligned FLUSH with Actor Name */}
                            {isExpanded && (
                              <div className="sm:ml-[46px] rounded-[10px] bg-surface-subtle border border-border-hairline grid grid-cols-1 md:grid-cols-[1.15fr_1.15fr_1.2fr] divide-y md:divide-y-0 md:divide-x divide-border-hairline overflow-hidden">
                                <div className="px-3.5 py-3 flex flex-col gap-1.5">
                                  <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                                    Changement
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold">
                                    <span className="px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary">
                                      {log.changeFrom || 'État initial'}
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                                    <span className="px-2 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash">
                                      {log.changeTo || 'Enregistré'}
                                    </span>
                                  </div>
                                </div>

                                <div className="px-3.5 py-3 flex flex-col gap-1.5">
                                  <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                                    Motif
                                  </span>
                                  <span className="text-[13px] font-medium text-ink leading-[18px]">
                                    {log.reason || log.subtitle}
                                  </span>
                                </div>

                                <div className="px-3.5 py-3 flex flex-col gap-1.5">
                                  <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                                    Effectué par
                                  </span>
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="w-6 h-6 rounded-full bg-primary-wash text-on-primary-wash text-[10px] font-semibold flex items-center justify-center shrink-0">
                                      {log.actorInitials}
                                    </span>
                                    <div className="flex flex-col leading-tight min-w-0">
                                      <span className="text-[12px] font-semibold text-ink truncate">
                                        {log.actorName}
                                      </span>
                                      <span className="font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                                        {log.fullDateTime}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
              ))}

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination du journal d'activité"
                  className="bg-surface border border-border-hairline rounded-card px-4 py-3 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <p className="text-[13px] font-medium text-ink-secondary tabular-nums">
                    Affichage{' '}
                    <span className="font-semibold text-ink">
                      {startIndex + 1}–{endIndex}
                    </span>{' '}
                    sur{' '}
                    <span className="font-semibold text-ink">{filteredLogs.length}</span>{' '}
                    action{filteredLogs.length > 1 ? 's' : ''}
                  </p>

                  <div className="flex items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => goToPage(safePage - 1)}
                      disabled={safePage <= 1}
                      className="inline-flex items-center gap-1 h-9 px-2.5 sm:px-3 rounded-control border border-border-hairline bg-surface text-[12px] sm:text-[13px] font-semibold text-ink hover:bg-surface-subtle hover:border-border-hover disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="sm:hidden">Préc.</span>
                      <span className="hidden sm:inline">Précédent</span>
                    </button>

                    <div className="flex items-center gap-1 overflow-x-auto">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                        const active = pageNum === safePage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => goToPage(pageNum)}
                            aria-current={active ? 'page' : undefined}
                            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-control text-[13px] font-semibold tabular-nums shrink-0 transition-all ${
                              active
                                ? 'bg-primary text-white shadow-card'
                                : 'bg-surface border border-border-hairline text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => goToPage(safePage + 1)}
                      disabled={safePage >= totalPages}
                      className="inline-flex items-center gap-1 h-9 px-2.5 sm:px-3 rounded-control border border-border-hairline bg-surface text-[12px] sm:text-[13px] font-semibold text-ink hover:bg-surface-subtle hover:border-border-hover disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    >
                      <span className="sm:hidden">Suiv.</span>
                      <span className="hidden sm:inline">Suivant</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>

        {/* Right Column: 24h Summary + Security Alerts */}
        <aside className="lg:col-span-4 flex flex-col gap-5">
          {/* Card: Récapitulatif activité */}
          <section className="bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-ink">Activité enregistrée</h2>
              <span className="font-mono text-[12px] font-medium text-ink-secondary tabular-nums">
                {liveSummary.total} actions
              </span>
            </div>

            {/* Clean Cobalt Mini Bar Chart */}
            <div className="flex flex-col gap-1.5 pt-1">
              <div className="h-20 flex items-end gap-2">
                {barHeights.map((h, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-t-[4px] transition-all ${
                      i === 5 ? 'bg-primary' : i === 4 ? 'bg-primary/80' : 'bg-primary-light/70'
                    }`}
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                <span>00:00</span>
                <span>12:00</span>
                <span>Maintenant</span>
              </div>
            </div>

            <div className="pt-3 border-t border-border-hairline flex flex-col gap-1 text-[13px]">
              {liveSummary.rows.map((row) => {
                const isSelected = activeTab === row.label;
                return (
                  <button
                    key={row.label}
                    type="button"
                    onClick={() => {
                      setActiveTab(isSelected ? 'Toutes' : row.label);
                      setCurrentPage(1);
                    }}
                    className={`flex items-center justify-between px-2 py-1.5 -mx-2 rounded-control transition-colors ${
                      isSelected ? 'bg-primary-wash/70' : 'hover:bg-surface-subtle'
                    }`}
                  >
                    <span className={isSelected ? 'font-semibold text-on-primary-wash' : 'text-ink-secondary'}>
                      {row.label}
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        'danger' in row && row.danger ? 'text-danger' : 'text-ink'
                      }`}
                    >
                      {row.val}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Card: Alertes sécurité */}
          <section className="bg-surface border border-border-hairline rounded-card p-5 shadow-card flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink">Alertes sécurité</h2>
              {activeAlerts.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-badge bg-warning-container text-on-warning-container text-[12px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
                  <span>Alerte</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-badge bg-success-container text-on-success-container text-[12px] font-semibold">
                  <span>RAS</span>
                </span>
              )}
            </div>

            {activeAlerts.length === 0 ? (
              <p className="text-[13px] text-ink-secondary">
                Aucune alerte de sécurité active. Toutes les vérifications ont été traitées.
              </p>
            ) : (
              activeAlerts.map((alert) => (
                <div key={alert.id} className="flex flex-col gap-3">
                  <div className="p-3.5 rounded-control bg-surface-subtle border border-border-hairline flex flex-col gap-1">
                    <p className="text-[13px] font-semibold text-ink">{alert.title}</p>
                    <p className="text-[12px] text-ink-secondary truncate">
                      {alert.targetEmail} · {alert.relativeTime}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => resolveAlert(alert.id, true)}
                    className="w-full h-10 px-4 rounded-control bg-danger text-white text-[13px] font-semibold hover:bg-danger/90 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" strokeWidth={1.75} />
                    <span>Suspendre le compte</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => resolveAlert(alert.id, false)}
                    className="text-[13px] font-semibold text-ink-secondary hover:text-ink transition-colors text-center"
                  >
                    Ignorer l&apos;alerte
                  </button>
                </div>
              ))
            )}
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
