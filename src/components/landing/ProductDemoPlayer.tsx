'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Calendar,
  CreditCard,
  Eye,
  Headphones,
  LayoutDashboard,
  Lock,
  LockOpen,
  Pause,
  Play,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from 'lucide-react';

interface SceneConfig {
  id: number;
  title: string;
  breadcrumb: string;
  caption: string;
}

const SCENES: SceneConfig[] = [
  {
    id: 0,
    title: "Vue d'ensemble",
    breadcrumb: "Vue d'ensemble",
    caption: 'Basculez sur 90j pour analyser revenus mensuels, inscriptions et rétention',
  },
  {
    id: 1,
    title: 'Filtrer un client',
    breadcrumb: 'Utilisateurs',
    caption: 'Recherche instantanée par nom, e-mail, statut ou forfait dans l’annuaire',
  },
  {
    id: 2,
    title: 'Bloquer & Auditer',
    breadcrumb: 'Utilisateurs · Modération',
    caption: 'Suspension en 1 clic avec notification immédiate et entrée dans le journal',
  },
  {
    id: 3,
    title: 'Rôles & RBAC',
    breadcrumb: 'Rôles & permissions',
    caption: 'Activez ou retirez une permission par rôle, appliquée côté API et UI',
  },
];

const SCENE_DURATION_MS = 5200;
const SEARCH_TEXT = 'Marc Dupont';

export function ProductDemoPlayer() {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState<'enter' | 'move' | 'click' | 'after'>('enter');
  const [typedCount, setTypedCount] = useState(0);
  const [rippleId, setRippleId] = useState(0);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setScene((prev) => (prev + 1) % SCENES.length);
    }, SCENE_DURATION_MS);
    return () => clearInterval(interval);
  }, [playing]);

  useEffect(() => {
    setPhase('enter');
    setTypedCount(0);

    const tMove = setTimeout(() => setPhase('move'), 420);
    const tClick = setTimeout(() => {
      setPhase('click');
      setRippleId((n) => n + 1);
    }, 1450);
    const tAfter = setTimeout(() => setPhase('after'), 2700);

    let typeInterval: ReturnType<typeof setInterval> | null = null;
    if (scene === 1) {
      const startTyping = setTimeout(() => {
        let i = 0;
        typeInterval = setInterval(() => {
          i += 1;
          setTypedCount(i);
          if (i >= SEARCH_TEXT.length && typeInterval) {
            clearInterval(typeInterval);
          }
        }, 72);
      }, 1450);
      return () => {
        clearTimeout(tMove);
        clearTimeout(tClick);
        clearTimeout(tAfter);
        clearTimeout(startTyping);
        if (typeInterval) clearInterval(typeInterval);
      };
    }

    return () => {
      clearTimeout(tMove);
      clearTimeout(tClick);
      clearTimeout(tAfter);
    };
  }, [scene]);

  const currentScene = SCENES[scene];
  const isActed = phase === 'click' || phase === 'after';

  const getCursorPos = (): { x: number; y: number } => {
    if (scene === 0) {
      return phase === 'enter' ? { x: 46, y: 64 } : { x: 82, y: 19 };
    }
    if (scene === 1) {
      return phase === 'enter' ? { x: 64, y: 58 } : { x: 30, y: 27 };
    }
    if (scene === 2) {
      return phase === 'enter' ? { x: 38, y: 34 } : { x: 88, y: 51 };
    }
    return phase === 'enter' ? { x: 35, y: 30 } : { x: 91, y: 78 };
  };

  const cursor = getCursorPos();
  const activePeriod = scene === 0 && isActed ? '90j' : '30j';
  const typedQuery = scene === 1 ? SEARCH_TEXT.slice(0, typedCount) : '';
  const marcSuspended = scene === 2 && isActed;
  const adminSettingsOn = scene === 3 && isActed;

  // Real PulseAdmin chart coordinates (30j vs 90j)
  const revenuePath =
    activePeriod === '90j'
      ? 'M 14 112 L 84 98 L 154 88 L 224 72 L 294 56 L 364 38 L 434 20'
      : 'M 14 102 L 84 94 L 154 96 L 224 78 L 294 68 L 364 46 L 434 34';
  const revenueArea = `${revenuePath} L 434 130 L 14 130 Z`;
  const signupPath =
    activePeriod === '90j'
      ? 'M 14 120 L 84 114 L 154 104 L 224 94 L 294 82 L 364 66 L 434 48'
      : 'M 14 116 L 84 112 L 154 108 L 224 98 L 294 92 L 364 76 L 434 64';
  const peakPoint = activePeriod === '90j' ? { x: 434, y: 20 } : { x: 364, y: 46 };

  const tableRows = [
    {
      initials: 'SB',
      name: 'Sarah Benali',
      email: 'sarah.benali@novalearn.fr',
      role: 'Admin',
      plan: 'Team',
      status: 'Actif' as const,
      date: '10/12/2026',
    },
    {
      initials: 'MD',
      name: 'Marc Dupont',
      email: 'marc.dupont@atelier-dupont.fr',
      role: 'Utilisateur',
      plan: 'Pro',
      status: marcSuspended ? ('Suspendu' as const) : ('Actif' as const),
      date: '09/12/2026',
    },
    {
      initials: 'AD',
      name: 'Awa Diallo',
      email: 'awa.diallo@campus-nord.fr',
      role: 'Support',
      plan: 'Pro',
      status: 'En attente' as const,
      date: '08/12/2026',
    },
    {
      initials: 'LM',
      name: 'Lucas Martin',
      email: 'lucas.martin@studio-m.fr',
      role: 'Utilisateur',
      plan: 'Free',
      status: 'Invité' as const,
      date: '07/12/2026',
    },
  ];

  const displayedRows =
    scene === 1 && typedQuery.length > 0
      ? tableRows.filter((r) => r.name.toLowerCase().includes(typedQuery.toLowerCase()))
      : tableRows;

  return (
    <div className="w-full rounded-[20px] bg-surface border border-border-hairline shadow-[0_32px_90px_-30px_rgba(15,23,42,0.28)] dark:shadow-[0_32px_90px_-24px_rgba(0,0,0,0.65)] overflow-hidden">
      {/* macOS / Browser Window Chrome */}
      <div className="px-4 py-2.5 bg-surface-subtle border-b border-border-hairline flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
          <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
          <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
        </div>

        <div className="px-2.5 sm:px-3 py-1 rounded-[7px] bg-background border border-border-hairline font-mono text-[10px] sm:text-[11px] text-ink-secondary truncate max-w-[175px] sm:max-w-none">
          pulseadmin-iota.vercel.app/{scene === 0 ? 'dashboard' : scene === 3 ? 'roles' : 'utilisateurs'}
        </div>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Mettre en pause la démonstration' : 'Reprendre la démonstration'}
          className="h-7 px-2.5 rounded-[7px] bg-surface border border-border-hairline text-[11.5px] font-semibold text-ink hover:bg-surface-muted transition-colors inline-flex items-center gap-1.5 shrink-0"
        >
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span className="hidden sm:inline">{playing ? 'Pause' : 'Lire'}</span>
        </button>
      </div>

      {/* REAL PULSEADMIN SHELL VIEWPORT */}
      <div className="relative flex min-h-[370px] sm:min-h-[480px] bg-background text-ink select-none overflow-hidden">
        {/* Real PulseAdmin Sidebar */}
        <aside className="hidden md:flex w-[196px] bg-surface border-r border-border-hairline p-4 flex-col justify-between shrink-0">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-badge bg-primary flex items-center justify-center shrink-0">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
              </span>
              <span className="text-[14px] font-bold tracking-[-0.015em] text-ink">
                PulseAdmin
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="px-2.5 pb-1 text-[10.5px] font-semibold text-ink-muted">
                Pilotage
              </span>
              {[
                { label: "Vue d'ensemble", icon: LayoutDashboard, active: scene === 0 },
                {
                  label: 'Utilisateurs',
                  icon: Users,
                  active: scene === 1 || scene === 2,
                  badge: '1 248',
                },
                { label: "Journal d'activité", icon: Activity, active: false },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <div
                    key={nav.label}
                    className={`px-2.5 py-2 rounded-[8px] flex items-center justify-between text-[12px] transition-colors ${
                      nav.active
                        ? 'bg-primary-wash text-on-primary-wash font-semibold'
                        : 'text-ink-secondary font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                      <span className="truncate">{nav.label}</span>
                    </span>
                    {nav.badge && (
                      <span className="px-1.5 py-0.5 rounded-[5px] bg-surface-muted font-mono text-[10px] text-ink-secondary">
                        {nav.badge}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-1">
              <span className="px-2.5 pb-1 text-[10.5px] font-semibold text-ink-muted">
                Plateforme
              </span>
              {[
                { label: 'Rôles & permissions', icon: ShieldCheck, active: scene === 3 },
                { label: 'Paramètres', icon: Settings, active: false },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <div
                    key={nav.label}
                    className={`px-2.5 py-2 rounded-[8px] flex items-center gap-2 text-[12px] transition-colors ${
                      nav.active
                        ? 'bg-primary-wash text-on-primary-wash font-semibold'
                        : 'text-ink-secondary font-medium'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                    <span className="truncate">{nav.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-border-hairline flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-primary-wash text-on-primary-wash text-[11px] font-bold flex items-center justify-center shrink-0">
              KM
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-ink truncate">Konrad Mdg</p>
              <p className="text-[10.5px] text-ink-secondary">Super admin</p>
            </div>
          </div>
        </aside>

        {/* Right Workspace Column (Real Topbar + Real Active Screen) */}
        <div className="flex-1 min-w-0 flex flex-col relative">
          {/* Real PulseAdmin Sticky Topbar */}
          <div className="h-12 px-4 sm:px-5 bg-surface border-b border-border-hairline flex items-center justify-between gap-3 shrink-0">
            <span className="text-[12.5px] font-semibold text-ink truncate">
              {currentScene.breadcrumb}
            </span>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 h-8 px-2.5 rounded-[8px] bg-surface-subtle border border-border-hairline text-[11.5px] text-ink-muted w-48 justify-between">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  <span>Rechercher…</span>
                </span>
                <kbd className="font-mono text-[10px] px-1 rounded bg-surface border border-border-hairline">
                  ⌘K
                </kbd>
              </div>
              <span className="relative w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary">
                <Bell className="w-4 h-4" />
                <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-accent-tangerine text-white text-[9px] font-bold flex items-center justify-center">
                  3
                </span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[8px] bg-primary text-on-primary text-[11.5px] font-semibold">
                <UserPlus className="w-3.5 h-3.5" />
                <span>Inviter un utilisateur</span>
              </span>
            </div>
          </div>

          {/* Floating Real PulseAdmin Toast on Action */}
          {marcSuspended && (
            <div className="animate-toast-in absolute top-14 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-control bg-surface border border-danger/35 shadow-elevated flex items-center gap-2.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-danger" />
              <span className="text-[12px] font-semibold text-ink">
                Compte Marc Dupont suspendu · Journal mis à jour
              </span>
            </div>
          )}

          {adminSettingsOn && (
            <div className="animate-toast-in absolute top-14 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-control bg-surface border border-primary/35 shadow-elevated flex items-center gap-2.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-[12px] font-semibold text-ink">
                Rôle Admin mis à jour (6/6 droits) · API synchronisée
              </span>
            </div>
          )}

          {/* REAL SCREEN CONTENT AREA */}
          <div className="flex-1 p-4 sm:p-5 flex flex-col gap-4 overflow-hidden">
            {/* SCENE 0: REAL VUE D'ENSEMBLE */}
            {scene === 0 && (
              <div key="real-overview" className="animate-scene-in flex flex-col gap-3.5 h-full">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[16px] font-bold tracking-[-0.02em] text-ink">
                      Vue d&apos;ensemble
                    </p>
                    <p className="text-[11.5px] text-ink-secondary">
                      Suivi en direct de Nova Learn
                    </p>
                  </div>
                  <div className="inline-flex p-0.5 rounded-[9px] bg-surface-muted border border-border-hairline">
                    {(['7j', '30j', '90j'] as const).map((p) => (
                      <span
                        key={p}
                        className={`px-2.5 py-1 rounded-[7px] font-mono text-[11px] font-semibold transition-all duration-200 ${
                          activePeriod === p
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-ink-secondary'
                        }`}
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Real 4 KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[
                    {
                      label: 'Utilisateurs actifs',
                      val: '1 248',
                      delta: activePeriod === '90j' ? '+21,5 %' : '+6,8 %',
                      tone: 'bg-success-container text-on-success-container',
                      icon: Users,
                    },
                    {
                      label: 'Revenu mensuel',
                      val: '18 420 €',
                      delta: activePeriod === '90j' ? '+28,9 %' : '+11,4 %',
                      tone: 'bg-primary-wash text-on-primary-wash',
                      icon: CreditCard,
                    },
                    {
                      label: 'Taux de rétention',
                      val: '94,2 %',
                      delta: activePeriod === '90j' ? '+2,1 pts' : '+0,8 pts',
                      tone: 'bg-surface-subtle text-ink-secondary',
                      icon: RefreshCw,
                    },
                    {
                      label: 'Inscriptions',
                      val: activePeriod === '90j' ? '268' : '84',
                      delta: 'Nouveau',
                      tone: 'bg-primary-wash text-on-primary-wash',
                      icon: UserPlus,
                    },
                  ].map((k) => {
                    const Icon = k.icon;
                    return (
                      <div
                        key={k.label}
                        className="bg-surface border border-border-hairline rounded-[11px] p-3 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <Icon className="w-3.5 h-3.5 text-ink-secondary" />
                          <span
                            className={`px-1.5 py-0.5 rounded-[5px] font-mono text-[10px] font-semibold ${k.tone}`}
                          >
                            {k.delta}
                          </span>
                        </div>
                        <span className="text-[10.5px] text-ink-secondary">{k.label}</span>
                        <span className="text-[17px] font-bold text-ink tabular-nums">
                          {k.val}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Real Dual-Axis Line Chart Card */}
                <div className="flex-1 bg-surface border border-border-hairline rounded-[12px] p-4 flex flex-col justify-between gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-bold text-ink">
                        Évolution des revenus &amp; inscriptions
                      </p>
                      <p className="text-[11px] text-ink-secondary">
                        Comparatif sur les {activePeriod === '90j' ? '90' : '30'} derniers jours
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-ink-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-primary" />
                        Revenus (€)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-primary-light" />
                        Inscriptions
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-accent-tangerine" />
                        Pic
                      </span>
                    </div>
                  </div>

                  <svg
                    viewBox="0 0 450 140"
                    className="w-full h-[140px] overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="pulseDemoGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="rgb(var(--color-primary))" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="rgb(var(--color-primary))" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {[30, 65, 100, 130].map((y) => (
                      <line
                        key={y}
                        x1="10"
                        y1={y}
                        x2="440"
                        y2={y}
                        stroke="rgb(var(--color-gridline))"
                        strokeDasharray="3 4"
                      />
                    ))}
                    <path d={revenueArea} fill="url(#pulseDemoGrad)" />
                    <path
                      d={signupPath}
                      fill="none"
                      stroke="rgb(var(--color-primary-light))"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={revenuePath}
                      fill="none"
                      stroke="rgb(var(--color-primary))"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={peakPoint.x}
                      cy={peakPoint.y}
                      r="5"
                      fill="rgb(var(--color-accent-tangerine))"
                      stroke="rgb(var(--color-surface))"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>
            )}

            {/* SCENES 1 & 2: REAL UTILISATEURS DIRECTORY + LOCK + LIVE LOG */}
            {(scene === 1 || scene === 2) && (
              <div key="real-users" className="animate-scene-in flex flex-col gap-3 h-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[16px] font-bold tracking-[-0.02em] text-ink">
                      Utilisateurs
                    </p>
                    <p className="text-[11.5px] text-ink-secondary">
                      {displayedRows.length} compte(s) affiché(s) · Synchronisé PostgreSQL
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-7 px-2.5 rounded-[7px] bg-surface border border-border-hairline text-[11px] font-medium text-ink-secondary inline-flex items-center">
                      Tous les rôles
                    </span>
                    <span className="h-7 px-2.5 rounded-[7px] bg-surface border border-border-hairline text-[11px] font-medium text-ink-secondary inline-flex items-center">
                      Exporter CSV
                    </span>
                  </div>
                </div>

                {/* Real Search Filter Bar */}
                <div
                  className={`h-9 px-3 rounded-control bg-surface border flex items-center gap-2 transition-all ${
                    scene === 1 && isActed
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-border-hairline'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 text-ink-secondary shrink-0" />
                  <span className="text-[12.5px] text-ink font-medium">
                    {typedQuery || (
                      <span className="text-ink-muted">
                        Filtrer par nom, adresse e-mail ou identifiant…
                      </span>
                    )}
                    {scene === 1 && isActed && (
                      <span className="inline-block w-[1.5px] h-3.5 bg-primary align-middle ml-0.5 animate-pulse" />
                    )}
                  </span>
                </div>

                {/* Real Users Table */}
                <div className="bg-surface border border-border-hairline rounded-[12px] overflow-hidden">
                  <div className="px-3.5 py-2 bg-surface-subtle border-b border-border-hairline grid grid-cols-12 text-[10.5px] font-semibold text-ink-secondary">
                    <span className="col-span-5">Utilisateur</span>
                    <span className="col-span-3">Statut</span>
                    <span className="col-span-2 hidden sm:block">Rôle</span>
                    <span className="col-span-4 sm:col-span-2 text-right">Actions</span>
                  </div>

                  <div className="divide-y divide-border-hairline/70">
                    {displayedRows.map((row) => {
                      const isSuspended = row.status === 'Suspendu';
                      const isPending = row.status === 'En attente';
                      const isInvited = row.status === 'Invité';
                      const highlight = row.name === 'Marc Dupont' && (scene === 2 || typedQuery.length > 0);
                      return (
                        <div
                          key={row.email}
                          className={`px-3.5 py-2.5 grid grid-cols-12 items-center gap-2 transition-colors duration-200 ${
                            highlight ? 'bg-primary-wash/35' : ''
                          }`}
                        >
                          <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-primary-wash text-on-primary-wash text-[10.5px] font-bold flex items-center justify-center shrink-0">
                              {row.initials}
                            </span>
                            <div className="min-w-0">
                              <p className="text-[12px] font-semibold text-ink truncate">
                                {row.name}
                              </p>
                              <p className="text-[10.5px] text-ink-secondary truncate">
                                {row.email}
                              </p>
                            </div>
                          </div>

                          <div className="col-span-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-[10.5px] font-semibold ${
                                isSuspended
                                  ? 'bg-danger-container text-on-danger-container'
                                  : isPending
                                    ? 'bg-warning-container text-on-warning-container'
                                    : isInvited
                                      ? 'bg-primary-wash text-on-primary-wash'
                                      : 'bg-success-container text-on-success-container'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSuspended
                                    ? 'bg-danger'
                                    : isPending
                                      ? 'bg-warning'
                                      : isInvited
                                        ? 'bg-primary'
                                        : 'bg-success'
                                }`}
                              />
                              {row.status}
                            </span>
                          </div>

                          <div className="col-span-2 hidden sm:block">
                            <span className="px-2 py-0.5 rounded-badge bg-surface-subtle border border-border-hairline text-[10.5px] font-medium text-ink">
                              {row.role}
                            </span>
                          </div>

                          <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-1.5">
                            <span
                              className={`w-7 h-7 rounded-[7px] border flex items-center justify-center transition-colors ${
                                isSuspended
                                  ? 'bg-success-container/80 border-success/30 text-on-success-container'
                                  : 'bg-danger-container/80 border-danger/30 text-on-danger-container'
                              }`}
                            >
                              {isSuspended ? (
                                <Lock className="w-3.5 h-3.5" />
                              ) : (
                                <LockOpen className="w-3.5 h-3.5" />
                              )}
                            </span>
                            <span className="w-7 h-7 rounded-[7px] bg-surface border border-border-hairline text-ink-secondary flex items-center justify-center">
                              <Eye className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Journal Strip at Bottom */}
                <div className="mt-auto bg-surface border border-border-hairline rounded-[10px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="inline-flex items-center gap-2 text-ink font-medium truncate">
                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">
                      {marcSuspended
                        ? 'Journal : Konrad Mdg a suspendu Marc Dupont (Actif → Suspendu)'
                        : 'Journal synchronisé · Filtrable par jour, plage ou mois'}
                    </span>
                  </span>
                  <span className="font-mono text-[10.5px] text-primary font-semibold shrink-0">
                    {marcSuspended ? "à l'instant" : 'Audit live'}
                  </span>
                </div>
              </div>
            )}

            {/* SCENE 3: REAL ROLES & PERMISSIONS */}
            {scene === 3 && (
              <div key="real-roles" className="animate-scene-in flex flex-col gap-3.5 h-full">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[16px] font-bold tracking-[-0.02em] text-ink">
                      Rôles &amp; permissions
                    </p>
                    <p className="text-[11.5px] text-ink-secondary">
                      4 rôles configurables · Contrôle serveur RBAC
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-badge bg-primary-wash text-on-primary-wash font-mono text-[11px] font-semibold">
                    Admin · {adminSettingsOn ? '6/6 droits' : '5/6 droits'}
                  </span>
                </div>

                {/* Real 4 Horizontal Role Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { name: 'Super admin', count: '1 membre', icon: ShieldCheck, active: false },
                    { name: 'Admin', count: '6 membres', icon: Users, active: true },
                    { name: 'Support', count: '4 membres', icon: Headphones, active: false },
                    { name: 'Utilisateur', count: '1 237', icon: User, active: false },
                  ].map((r) => {
                    const Icon = r.icon;
                    return (
                      <div
                        key={r.name}
                        className={`p-2.5 rounded-[10px] border flex flex-col gap-1 transition-colors ${
                          r.active
                            ? 'bg-primary-wash border-primary/40 text-on-primary-wash'
                            : 'bg-surface border-border-hairline text-ink'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon className="w-3.5 h-3.5" />
                          <span className="font-mono text-[9.5px] opacity-75">{r.count}</span>
                        </div>
                        <span className="text-[12px] font-bold truncate">{r.name}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Real Permission Rows */}
                <div className="flex-1 bg-surface border border-border-hairline rounded-[12px] divide-y divide-border-hairline/70 overflow-hidden">
                  {[
                    {
                      title: 'Voir les utilisateurs',
                      desc: 'Accéder à la liste et aux profils des membres.',
                      on: true,
                    },
                    {
                      title: 'Bloquer ou débloquer un compte',
                      desc: 'Suspendre un accès et révoquer sa session instantanément.',
                      on: true,
                    },
                    {
                      title: "Consulter le journal d'activité",
                      desc: 'Voir l’historique horodaté et les alertes sécurité.',
                      on: true,
                    },
                    {
                      title: 'Modifier les paramètres globaux',
                      desc: 'Changer le domaine, les inscriptions ou le mode maintenance.',
                      on: adminSettingsOn,
                      target: true,
                    },
                  ].map((p) => (
                    <div
                      key={p.title}
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                        p.target ? 'bg-primary-wash/35' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink truncate">{p.title}</p>
                        <p className="text-[10.5px] text-ink-secondary truncate">{p.desc}</p>
                      </div>
                      <span
                        className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors duration-200 shrink-0 ${
                          p.on ? 'bg-primary justify-end' : 'bg-border-strong justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Animated Cursor with Click Ripple */}
          <div
            aria-hidden="true"
            style={{
              left: `${cursor.x}%`,
              top: `${cursor.y}%`,
              transition:
                'left 760ms cubic-bezier(0.77, 0, 0.175, 1), top 760ms cubic-bezier(0.77, 0, 0.175, 1)',
            }}
            className="pointer-events-none absolute z-30"
          >
            {phase === 'click' && (
              <span
                key={rippleId}
                className="animate-click-ripple absolute left-1 top-1 w-8 h-8 rounded-full border-2 border-primary bg-primary/20"
              />
            )}
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              className="drop-shadow-[0_4px_10px_rgba(15,23,42,0.4)]"
            >
              <path
                d="M5 3L19 12L12 13.5L9 20L5 3Z"
                fill="#2547D0"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Chapter Timeline Bar */}
      <div className="px-3 sm:px-4 py-2.5 sm:py-3 bg-surface-subtle border-t border-border-hairline flex flex-col gap-2 sm:gap-2.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2">
          {SCENES.map((s) => {
            const active = s.id === scene;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setScene(s.id)}
                className={`relative overflow-hidden px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-[8px] sm:rounded-[9px] text-left border transition-colors ${
                  active
                    ? 'bg-surface border-primary/40 text-ink'
                    : 'bg-background/60 border-border-hairline text-ink-secondary hover:text-ink hover:bg-surface'
                }`}
              >
                <span className="block text-[11px] sm:text-[12px] font-semibold truncate">
                  {s.title}
                </span>
                <span className="block text-[10px] sm:text-[10.5px] text-ink-secondary truncate mt-0.5">
                  {s.breadcrumb}
                </span>
                {active && playing && (
                  <span
                    key={`prog-${scene}`}
                    className="animate-demo-progress absolute bottom-0 left-0 right-0 h-[2.5px] bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] sm:text-[12px] text-ink-secondary text-center sm:text-left">
          {currentScene.caption}
        </p>
      </div>
    </div>
  );
}
