'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ActivityLog } from '@/types/pulseadmin';

export type DatePeriodFilter =
  | { mode: 'all' }
  | { mode: 'day'; startIso: string; endIso: string }
  | { mode: 'month'; year: number; month: number }; // month: 0-11

export const DEMO_TODAY_ISO = '2026-12-10';

const MONTHS_FULL = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

const MONTHS_SHORT = [
  'Janv.',
  'Févr.',
  'Mars',
  'Avr.',
  'Mai',
  'Juin',
  'Juil.',
  'Août',
  'Sept.',
  'Oct.',
  'Nov.',
  'Déc.',
];

const WEEKDAYS = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIso(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

function parseIso(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y || 2026, month: (m || 12) - 1, day: d || 10 };
}

export function formatIsoShort(iso: string): string {
  const { year, month, day } = parseIso(iso);
  return `${pad2(day)} ${MONTHS_SHORT[month].toLowerCase()} ${year}`;
}

export function formatIsoDayMonth(iso: string): string {
  const { month, day } = parseIso(iso);
  return `${pad2(day)} ${MONTHS_SHORT[month].toLowerCase()}`;
}

export function matchesDatePeriod(dateIso: string, filter: DatePeriodFilter): boolean {
  if (filter.mode === 'all') return true;
  if (filter.mode === 'day') {
    return dateIso >= filter.startIso && dateIso <= filter.endIso;
  }
  const prefix = `${filter.year}-${pad2(filter.month + 1)}-`;
  return dateIso.startsWith(prefix);
}

export function formatPeriodLabel(filter: DatePeriodFilter): string {
  if (filter.mode === 'all') return 'Toutes les dates';
  if (filter.mode === 'month') {
    return `${MONTHS_FULL[filter.month]} ${filter.year}`;
  }
  if (filter.startIso === filter.endIso) {
    if (filter.startIso === DEMO_TODAY_ISO) return "Aujourd'hui (10 déc.)";
    return formatIsoShort(filter.startIso);
  }
  const start = parseIso(filter.startIso);
  const end = parseIso(filter.endIso);
  if (start.year === end.year) {
    return `${formatIsoDayMonth(filter.startIso)} → ${formatIsoShort(filter.endIso)}`;
  }
  return `${formatIsoShort(filter.startIso)} → ${formatIsoShort(filter.endIso)}`;
}

interface ActivityCalendarFilterProps {
  logs: ActivityLog[];
  value: DatePeriodFilter;
  onChange: (next: DatePeriodFilter) => void;
}

export function ActivityCalendarFilter({
  logs,
  value,
  onChange,
}: ActivityCalendarFilterProps) {
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'day' | 'month'>(
    value.mode === 'month' ? 'month' : 'day'
  );
  const [cursorYear, setCursorYear] = useState(2026);
  const [cursorMonth, setCursorMonth] = useState(11); // December 2026
  const [awaitingRangeEnd, setAwaitingRangeEnd] = useState(false);
  const [hoverIso, setHoverIso] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Sync view when popover opens
  useEffect(() => {
    if (!open) return;
    if (value.mode === 'month') {
      setViewMode('month');
      setCursorYear(value.year);
      setCursorMonth(value.month);
    } else if (value.mode === 'day') {
      const parsed = parseIso(value.startIso);
      setCursorYear(parsed.year);
      setCursorMonth(parsed.month);
    }
    setAwaitingRangeEnd(false);
    setHoverIso(null);
  }, [open, value]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Index logs by day and by YYYY-MM for instant dots and counters
  const { dayStats, monthStats } = useMemo(() => {
    const byDay = new Map<string, { count: number; hasSecurity: boolean }>();
    const byMonth = new Map<string, { count: number; hasSecurity: boolean }>();

    for (const log of logs) {
      const iso = log.dateIso || DEMO_TODAY_ISO;
      const prevDay = byDay.get(iso) ?? { count: 0, hasSecurity: false };
      prevDay.count += 1;
      if (log.category === 'Sécurité') prevDay.hasSecurity = true;
      byDay.set(iso, prevDay);

      const ym = iso.slice(0, 7);
      const prevMonth = byMonth.get(ym) ?? { count: 0, hasSecurity: false };
      prevMonth.count += 1;
      if (log.category === 'Sécurité') prevMonth.hasSecurity = true;
      byMonth.set(ym, prevMonth);
    }

    return { dayStats: byDay, monthStats: byMonth };
  }, [logs]);

  const matchingCount = useMemo(
    () => logs.filter((l) => matchesDatePeriod(l.dateIso || DEMO_TODAY_ISO, value)).length,
    [logs, value]
  );

  // Build Monday-first calendar cells for cursorYear / cursorMonth
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(cursorYear, cursorMonth, 1);
    // JS getDay(): 0=Sun..6=Sat -> convert to Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();

    const cells: ({ iso: string; day: number } | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIso(cursorYear, cursorMonth, d), day: d });
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  const handlePrevMonth = () => {
    if (cursorMonth === 0) {
      setCursorMonth(11);
      setCursorYear((y) => y - 1);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (cursorMonth === 11) {
      setCursorMonth(0);
      setCursorYear((y) => y + 1);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    if (awaitingRangeEnd && value.mode === 'day') {
      if (iso === value.startIso) {
        onChange({ mode: 'day', startIso: iso, endIso: iso });
      } else {
        const [startIso, endIso] = iso < value.startIso ? [iso, value.startIso] : [value.startIso, iso];
        onChange({ mode: 'day', startIso, endIso });
      }
      setAwaitingRangeEnd(false);
      setHoverIso(null);
      return;
    }

    onChange({ mode: 'day', startIso: iso, endIso: iso });
    setAwaitingRangeEnd(true);
  };

  const handleMonthClick = (monthIndex: number) => {
    onChange({ mode: 'month', year: cursorYear, month: monthIndex });
    setAwaitingRangeEnd(false);
    setOpen(false);
  };

  const applyPreset = (preset: 'today' | '7d' | 'month' | 'all') => {
    setAwaitingRangeEnd(false);
    setHoverIso(null);
    if (preset === 'all') {
      onChange({ mode: 'all' });
      setOpen(false);
      return;
    }
    if (preset === 'today') {
      setCursorYear(2026);
      setCursorMonth(11);
      setViewMode('day');
      onChange({ mode: 'day', startIso: DEMO_TODAY_ISO, endIso: DEMO_TODAY_ISO });
      setOpen(false);
      return;
    }
    if (preset === '7d') {
      setCursorYear(2026);
      setCursorMonth(11);
      setViewMode('day');
      onChange({ mode: 'day', startIso: '2026-12-04', endIso: DEMO_TODAY_ISO });
      setOpen(false);
      return;
    }
    if (preset === 'month') {
      setCursorYear(2026);
      setCursorMonth(11);
      onChange({ mode: 'month', year: 2026, month: 11 });
      setOpen(false);
    }
  };

  // Visual preview bounds while hovering during range selection
  const visualRange = useMemo(() => {
    if (value.mode !== 'day') return null;
    if (awaitingRangeEnd && hoverIso) {
      return hoverIso < value.startIso
        ? { start: hoverIso, end: value.startIso }
        : { start: value.startIso, end: hoverIso };
    }
    return { start: value.startIso, end: value.endIso };
  }, [value, awaitingRangeEnd, hoverIso]);

  const isFiltered = value.mode !== 'all';
  const triggerLabel = formatPeriodLabel(value);

  const isPresetActive = (preset: 'today' | '7d' | 'month' | 'all') => {
    if (preset === 'all') return value.mode === 'all';
    if (preset === 'today')
      return value.mode === 'day' && value.startIso === DEMO_TODAY_ISO && value.endIso === DEMO_TODAY_ISO;
    if (preset === '7d')
      return value.mode === 'day' && value.startIso === '2026-12-04' && value.endIso === DEMO_TODAY_ISO;
    if (preset === 'month')
      return value.mode === 'month' && value.year === 2026 && value.month === 11;
    return false;
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger Control */}
      <div className="inline-flex items-center w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`h-10 inline-flex items-center justify-between sm:justify-start gap-2 px-3 w-full sm:w-auto rounded-control border text-[13px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
            isFiltered
              ? 'bg-primary-wash/75 border-primary/35 text-on-primary-wash hover:bg-primary-wash pr-8'
              : 'bg-surface-subtle border-border-hairline text-ink hover:bg-surface hover:border-border-hover'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Calendar
              className={`w-4 h-4 shrink-0 ${isFiltered ? 'text-primary' : 'text-ink-secondary'}`}
              strokeWidth={1.6}
            />
            <span className="truncate whitespace-nowrap">{triggerLabel}</span>
          </span>
          {!isFiltered && (
            <ChevronDown
              className={`w-3.5 h-3.5 text-ink-muted shrink-0 transition-transform ${
                open ? 'rotate-180' : ''
              }`}
              strokeWidth={1.7}
            />
          )}
        </button>

        {isFiltered && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ mode: 'all' });
              setAwaitingRangeEnd(false);
            }}
            aria-label="Effacer le filtre de période"
            title="Afficher toutes les dates"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full inline-flex items-center justify-center text-on-primary-wash/80 hover:text-on-primary-wash hover:bg-primary/15 transition-colors"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Popover Calendar (centered modal sheet on mobile, anchored dropdown on desktop) */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/40 dark:bg-black/65 sm:bg-transparent dark:sm:bg-transparent sm:block sm:p-0 sm:static"
          onClick={() => setOpen(false)}
        >
          {/* Desktop click-outside backdrop */}
          <div
            className="hidden sm:block fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Filtrer le journal par calendrier"
            onClick={(e) => e.stopPropagation()}
            className="animate-toast-in relative sm:absolute sm:right-0 sm:mt-2 w-full max-w-[350px] sm:w-[336px] max-h-[85dvh] overflow-y-auto overscroll-contain bg-surface border border-border-hairline rounded-card shadow-elevated z-50"
          >
            {/* Header: Mode Switch (Par jour / Par mois) */}
            <div className="px-4 pt-3.5 pb-3 border-b border-border-hairline flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-ink">Période d&apos;activité</span>
                <div className="inline-flex items-center p-0.5 rounded-[8px] bg-surface-muted border border-border-hairline">
                  <button
                    type="button"
                    onClick={() => setViewMode('day')}
                    className={`px-2.5 py-1 rounded-[6px] text-[12px] font-semibold transition-all ${
                      viewMode === 'day'
                        ? 'bg-surface text-primary shadow-card'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Par jour
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('month')}
                    className={`px-2.5 py-1 rounded-[6px] text-[12px] font-semibold transition-all ${
                      viewMode === 'month'
                        ? 'bg-surface text-primary shadow-card'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Par mois
                  </button>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'today', label: "Aujourd'hui" },
                    { id: '7d', label: '7 derniers jours' },
                    { id: 'month', label: 'Ce mois' },
                    { id: 'all', label: 'Tout' },
                  ] as const
                ).map((preset) => {
                  const active = isPresetActive(preset.id);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`px-2.5 py-1 rounded-badge text-[11px] font-semibold border transition-colors ${
                        active
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface-subtle text-ink-secondary border-border-hairline hover:bg-surface hover:text-ink'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="p-4">
              {viewMode === 'day' ? (
                <div className="flex flex-col gap-3">
                  {/* Month Navigation */}
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      aria-label="Mois précédent"
                      className="w-8 h-8 rounded-control border border-border-hairline bg-surface hover:bg-surface-subtle text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('month')}
                      title="Choisir un mois"
                      className="px-2.5 py-1 rounded-control text-[13px] font-bold text-ink hover:bg-surface-subtle transition-colors"
                    >
                      {MONTHS_FULL[cursorMonth]} {cursorYear}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      aria-label="Mois suivant"
                      className="w-8 h-8 rounded-control border border-border-hairline bg-surface hover:bg-surface-subtle text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Weekday Labels */}
                  <div className="grid grid-cols-7 text-center">
                    {WEEKDAYS.map((wd) => (
                      <span
                        key={wd}
                        className="text-[11px] font-semibold text-ink-muted py-1 select-none"
                      >
                        {wd}
                      </span>
                    ))}
                  </div>

                  {/* Day Grid */}
                  <div
                    className="grid grid-cols-7 gap-y-1"
                    onMouseLeave={() => setHoverIso(null)}
                  >
                    {calendarDays.map((cell, idx) => {
                      if (!cell) {
                        return <span key={`empty-${idx}`} className="h-9" />;
                      }

                      const stat = dayStats.get(cell.iso);
                      const hasActivity = Boolean(stat && stat.count > 0);
                      const hasSecurity = Boolean(stat?.hasSecurity);
                      const isToday = cell.iso === DEMO_TODAY_ISO;

                      const isStart = visualRange?.start === cell.iso;
                      const isEnd = visualRange?.end === cell.iso;
                      const isSingle = isStart && isEnd;
                      const isInRange =
                        Boolean(visualRange) &&
                        cell.iso > visualRange!.start &&
                        cell.iso < visualRange!.end;

                      return (
                        <div
                          key={cell.iso}
                          className={`relative flex items-center justify-center h-9 ${
                            isInRange
                              ? 'bg-primary-wash/80'
                              : isStart && !isSingle
                              ? 'bg-gradient-to-r from-transparent from-50% to-primary-wash/80 to-50%'
                              : isEnd && !isSingle
                              ? 'bg-gradient-to-l from-transparent from-50% to-primary-wash/80 to-50%'
                              : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleDayClick(cell.iso)}
                            onMouseEnter={() => {
                              if (awaitingRangeEnd) setHoverIso(cell.iso);
                            }}
                            title={
                              hasActivity
                                ? `${stat!.count} action${stat!.count > 1 ? 's' : ''} le ${formatIsoShort(cell.iso)}`
                                : `Aucune activité le ${formatIsoShort(cell.iso)}`
                            }
                            className={`relative z-10 w-8 h-8 rounded-[9px] flex flex-col items-center justify-center text-[12px] tabular-nums transition-all ${
                              isStart || isEnd
                                ? 'bg-primary text-white font-bold shadow-card'
                                : isInRange
                                ? 'text-on-primary-wash font-semibold hover:bg-primary/15'
                                : isToday
                                ? 'border border-primary/50 text-primary font-bold hover:bg-primary-wash/60'
                                : hasActivity
                                ? 'text-ink font-semibold hover:bg-surface-muted'
                                : 'text-ink-muted hover:bg-surface-subtle hover:text-ink-secondary'
                            }`}
                          >
                            <span className="leading-none">{cell.day}</span>
                            {hasActivity && (
                              <span
                                className={`mt-0.5 w-1.5 h-1.5 rounded-full ${
                                  isStart || isEnd
                                    ? 'bg-white'
                                    : hasSecurity
                                    ? 'bg-warning'
                                    : 'bg-primary'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Helper & Dot Legend */}
                  <div className="pt-2 border-t border-border-hairline flex flex-col gap-1.5">
                    <p className="text-[11px] text-ink-secondary leading-snug">
                      {awaitingRangeEnd
                        ? 'Cliquez sur une seconde date pour définir une plage, ou validez ce jour.'
                        : 'Cliquez sur un jour, puis sur un second pour filtrer une plage.'}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
                        <span>Activité</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
                        <span>Alerte sécurité</span>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {/* Year Navigation */}
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCursorYear((y) => y - 1)}
                      aria-label="Année précédente"
                      className="w-8 h-8 rounded-control border border-border-hairline bg-surface hover:bg-surface-subtle text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[14px] font-bold text-ink tabular-nums">
                      {cursorYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCursorYear((y) => y + 1)}
                      aria-label="Année suivante"
                      className="w-8 h-8 rounded-control border border-border-hairline bg-surface hover:bg-surface-subtle text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 12 Months Grid */}
                  <div className="grid grid-cols-3 gap-2">
                    {MONTHS_SHORT.map((label, monthIdx) => {
                      const ymKey = `${cursorYear}-${pad2(monthIdx + 1)}`;
                      const stat = monthStats.get(ymKey);
                      const count = stat?.count ?? 0;
                      const selected =
                        value.mode === 'month' &&
                        value.year === cursorYear &&
                        value.month === monthIdx;

                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => handleMonthClick(monthIdx)}
                          className={`px-2.5 py-2.5 rounded-control border text-left flex flex-col gap-1 transition-all ${
                            selected
                              ? 'bg-primary border-primary text-white shadow-card'
                              : count > 0
                              ? 'bg-surface border-border-hairline text-ink hover:border-primary/40 hover:bg-primary-wash/40'
                              : 'bg-surface-subtle/60 border-border-hairline/70 text-ink-muted hover:bg-surface hover:text-ink-secondary'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[12px] font-semibold">{label}</span>
                            {stat?.hasSecurity && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  selected ? 'bg-white' : 'bg-warning'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              selected
                                ? 'text-white/85 font-semibold'
                                : count > 0
                                ? 'text-primary font-semibold'
                                : 'text-ink-muted'
                            }`}
                          >
                            {count > 0 ? `${count} action${count > 1 ? 's' : ''}` : 'Aucune'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 bg-surface-subtle border-t border-border-hairline flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink-secondary tabular-nums">
                {matchingCount} action{matchingCount > 1 ? 's' : ''} trouvée{matchingCount > 1 ? 's' : ''}
              </span>
              <div className="flex items-center gap-2">
                {isFiltered && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ mode: 'all' });
                      setAwaitingRangeEnd(false);
                    }}
                    className="px-2.5 py-1 rounded-control text-[12px] font-semibold text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors"
                  >
                    Réinitialiser
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAwaitingRangeEnd(false);
                    setOpen(false);
                  }}
                  className="px-3 py-1 rounded-control bg-primary text-white text-[12px] font-semibold hover:bg-primary-hover transition-colors"
                >
                  Appliquer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
