'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  LayoutDashboard,
  Lock,
  LockOpen,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface SceneConfig {
  id: number;
  label: string;
  route: string;
  caption: string;
}

const SCENES: SceneConfig[] = [
  {
    id: 0,
    label: '1. Piloter les KPIs',
    route: 'pulseadmin / dashboard',
    caption: 'Basculez entre 7j, 30j et 90j pour suivre revenus et rétention',
  },
  {
    id: 1,
    label: '2. Filtrer un client',
    route: 'pulseadmin / utilisateurs',
    caption: 'Recherchez et filtrez instantanément par nom, e-mail, rôle ou statut',
  },
  {
    id: 2,
    label: '3. Bloquer en 1 clic',
    route: 'pulseadmin / utilisateurs',
    caption: 'Suspendez un compte et tracez immédiatement l’action dans le journal',
  },
  {
    id: 3,
    label: '4. Gérer les rôles',
    route: 'pulseadmin / roles',
    caption: 'Activez ou retirez une permission RBAC appliquée côté API et interface',
  },
];

const SCENE_DURATION_MS = 4600;
const SEARCH_TARGET = 'Marc Dupont';

export function ProductDemoPlayer() {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [step, setStep] = useState<'idle' | 'move' | 'act'>('idle');
  const [typedChars, setTypedChars] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);

  // Respect prefers-reduced-motion on initial mount
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPlaying(false);
    }
  }, []);

  // Auto-advance scenes
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setScene((prev) => (prev + 1) % SCENES.length);
    }, SCENE_DURATION_MS);
    return () => clearInterval(timer);
  }, [playing]);

  // Choreograph steps inside each scene
  useEffect(() => {
    setStep('idle');
    setTypedChars(0);

    const t1 = setTimeout(() => setStep('move'), 350);
    const t2 = setTimeout(() => {
      setStep('act');
      setRippleKey((k) => k + 1);
    }, 1350);

    let typeTimer: ReturnType<typeof setInterval> | null = null;
    if (scene === 1) {
      const startTyping = setTimeout(() => {
        let count = 0;
        typeTimer = setInterval(() => {
          count += 1;
          setTypedChars(count);
          if (count >= SEARCH_TARGET.length && typeTimer) {
            clearInterval(typeTimer);
          }
        }, 70);
      }, 1350);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(startTyping);
        if (typeTimer) clearInterval(typeTimer);
      };
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [scene]);

  const jumpTo = (index: number) => {
    setScene(index);
  };

  // Cursor position (percentage inside the viewport) per scene & phase
  const getCursorCoords = (): { x: number; y: number } => {
    if (scene === 0) {
      return step === 'idle' ? { x: 48, y: 58 } : { x: 87, y: 14 };
    }
    if (scene === 1) {
      return step === 'idle' ? { x: 76, y: 62 } : { x: 38, y: 20 };
    }
    if (scene === 2) {
      return step === 'idle' ? { x: 40, y: 24 } : { x: 87, y: 49 };
    }
    return step === 'idle' ? { x: 32, y: 28 } : { x: 85, y: 74 };
  };

  const cursor = getCursorCoords();
  const activePeriod = scene === 0 && step === 'act' ? '90j' : '30j';
  const kpiBars =
    activePeriod === '90j' ? [34, 46, 54, 66, 76, 86, 98] : [44, 52, 48, 60, 68, 76, 84];
  const typedQuery = scene === 1 ? SEARCH_TARGET.slice(0, typedChars) : '';
  const marcBlocked = scene === 2 && step === 'act';
  const adminEditEnabled = scene === 3 && step === 'act';

  const currentScene = SCENES[scene];

  const allDemoUsers = [
    {
      initials: 'SB',
      name: 'Sarah Benali',
      email: 'sarah.benali@novalearn.fr',
      role: 'Admin',
      status: 'Actif' as const,
    },
    {
      initials: 'MD',
      name: 'Marc Dupont',
      email: 'marc.dupont@atelier.fr',
      role: 'Utilisateur',
      status: marcBlocked ? ('Suspendu' as const) : ('Actif' as const),
    },
    {
      initials: 'AD',
      name: 'Awa Diallo',
      email: 'awa.diallo@campus.fr',
      role: 'Support',
      status: 'Actif' as const,
    },
  ];

  const visibleUsers =
    scene === 1 && typedQuery.length > 0
      ? allDemoUsers.filter((u) =>
          u.name.toLowerCase().includes(typedQuery.trim().toLowerCase())
        )
      : allDemoUsers;

  return (
    <div className="bg-surface border border-border-hairline rounded-[18px] shadow-[0_28px_70px_-24px_rgba(15,23,42,0.25)] overflow-hidden">
      {/* Window Top Bar */}
      <div className="px-4 py-3 bg-surface-subtle border-b border-border-hairline flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-border-strong shrink-0" />
          <span className="w-2.5 h-2.5 rounded-full bg-border-strong shrink-0" />
          <span className="w-2.5 h-2.5 rounded-full bg-border-strong shrink-0" />
          <span className="ml-2 font-mono text-[11px] font-medium text-ink-secondary truncate">
            {currentScene.route}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash font-mono text-[10.5px] font-semibold shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span>Démo interactive</span>
        </span>
      </div>

      {/* Animated App Viewport */}
      <div className="relative flex min-h-[345px] sm:min-h-[370px] bg-background overflow-hidden select-none">
        {/* Mini Sidebar */}
        <div className="hidden sm:flex w-[146px] bg-surface border-r border-border-hairline p-3 flex-col justify-between shrink-0">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 px-2 py-1.5 mb-2">
              <span className="w-5 h-5 rounded-[5px] bg-primary flex items-center justify-center">
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
              </span>
              <span className="text-[12px] font-bold text-ink">PulseAdmin</span>
            </div>

            {[
              { label: "Vue d'ensemble", icon: LayoutDashboard, active: scene === 0 },
              { label: 'Utilisateurs', icon: Users, active: scene === 1 || scene === 2 },
              { label: 'Journal', icon: Activity, active: false },
              { label: 'Rôles & RBAC', icon: ShieldCheck, active: scene === 3 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`px-2 py-1.5 rounded-[7px] flex items-center gap-2 text-[11.5px] font-medium transition-colors duration-200 ${
                    item.active
                      ? 'bg-primary-wash text-on-primary-wash font-semibold'
                      : 'text-ink-secondary'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-border-hairline flex items-center gap-2 px-1">
            <span className="w-6 h-6 rounded-full bg-primary-wash text-on-primary-wash text-[10px] font-bold flex items-center justify-center shrink-0">
              KM
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-ink truncate">Konrad Mdg</p>
              <p className="text-[9.5px] text-ink-secondary">Super admin</p>
            </div>
          </div>
        </div>

        {/* Main Animated Screen Canvas */}
        <div className="flex-1 p-4 sm:p-5 flex flex-col gap-3.5 relative overflow-hidden">
          {/* Live Floating Action Toast for Scenes 2 & 3 */}
          {marcBlocked && (
            <div
              key="toast-block"
              className="animate-toast-in absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-surface border border-danger/30 shadow-elevated flex items-center gap-2 whitespace-nowrap"
            >
              <span className="w-2 h-2 rounded-full bg-danger" />
              <span className="text-[11.5px] font-semibold text-ink">
                Marc Dupont suspendu · Journal mis à jour
              </span>
            </div>
          )}

          {adminEditEnabled && (
            <div
              key="toast-role"
              className="animate-toast-in absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-surface border border-primary/30 shadow-elevated flex items-center gap-2 whitespace-nowrap"
            >
              <span className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-[11.5px] font-semibold text-ink">
                Rôle Admin : 6/6 droits · API synchronisée
              </span>
            </div>
          )}

          {/* SCENE 0: KPI DASHBOARD */}
          {scene === 0 && (
            <div key="scene-0" className="animate-scene-in flex flex-col gap-3.5 h-full">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-bold text-ink">Vue d&apos;ensemble</p>
                  <p className="text-[11px] text-ink-secondary">Suivi en temps réel</p>
                </div>
                <div className="inline-flex p-0.5 rounded-[8px] bg-surface border border-border-hairline">
                  {(['7j', '30j', '90j'] as const).map((p) => (
                    <span
                      key={p}
                      className={`px-2 py-0.5 rounded-[6px] font-mono text-[10.5px] font-semibold transition-colors duration-200 ${
                        activePeriod === p
                          ? 'bg-primary text-on-primary'
                          : 'text-ink-secondary'
                      }`}
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-surface border border-border-hairline rounded-[10px] p-3">
                  <span className="text-[10.5px] text-ink-secondary block">Utilisateurs</span>
                  <span className="text-[17px] font-bold text-ink tabular-nums block mt-0.5">
                    1 248
                  </span>
                  <span className="inline-block mt-1 px-1.5 py-0.5 rounded-[5px] bg-success-container text-on-success-container font-mono text-[10px] font-semibold transition-all">
                    {activePeriod === '90j' ? '+21,5 %' : '+6,8 %'}
                  </span>
                </div>
                <div className="bg-surface border border-border-hairline rounded-[10px] p-3">
                  <span className="text-[10.5px] text-ink-secondary block">MRR</span>
                  <span className="text-[17px] font-bold text-ink tabular-nums block mt-0.5">
                    18 420 €
                  </span>
                  <span className="inline-block mt-1 px-1.5 py-0.5 rounded-[5px] bg-primary-wash text-on-primary-wash font-mono text-[10px] font-semibold transition-all">
                    {activePeriod === '90j' ? '+28,9 %' : '+11,4 %'}
                  </span>
                </div>
                <div className="bg-surface border border-border-hairline rounded-[10px] p-3">
                  <span className="text-[10.5px] text-ink-secondary block">Rétention</span>
                  <span className="text-[17px] font-bold text-ink tabular-nums block mt-0.5">
                    94,2 %
                  </span>
                  <span className="inline-block mt-1 px-1.5 py-0.5 rounded-[5px] bg-surface-subtle text-ink-secondary font-mono text-[10px] font-semibold">
                    {activePeriod === '90j' ? '+2,1 pts' : '+0,8 pts'}
                  </span>
                </div>
              </div>

              <div className="flex-1 bg-surface border border-border-hairline rounded-[10px] p-3.5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-bold text-ink">
                    Évolution des revenus ({activePeriod})
                  </span>
                  <span className="font-mono text-[10px] text-primary font-semibold">
                    PostgreSQL live
                  </span>
                </div>
                <div className="h-28 flex items-end gap-2 pt-2">
                  {kpiBars.map((val, i) => (
                    <div key={i} className="flex-1 h-full flex items-end">
                      <div
                        style={{
                          height: '100%',
                          transform: `scaleY(${val / 100})`,
                          transformOrigin: 'bottom',
                          transition: `transform 480ms cubic-bezier(0.23, 1, 0.32, 1) ${i * 35}ms`,
                        }}
                        className={`w-full rounded-t-[6px] ${
                          i === kpiBars.length - 1
                            ? 'bg-primary'
                            : i === kpiBars.length - 2
                              ? 'bg-primary/70'
                              : 'bg-primary-wash'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SCENES 1 & 2: USERS FILTERING & 1-CLICK LOCK */}
          {(scene === 1 || scene === 2) && (
            <div key="scene-users" className="animate-scene-in flex flex-col gap-3 h-full">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-bold text-ink">Utilisateurs</p>
                  <p className="text-[11px] text-ink-secondary">
                    {scene === 1 ? 'Filtrage instantané' : 'Modération en 1 clic'}
                  </p>
                </div>
                <span className="px-2 py-1 rounded-[7px] bg-primary text-on-primary text-[11px] font-semibold">
                  + Inviter
                </span>
              </div>

              {/* Search Bar */}
              <div
                className={`h-9 px-3 rounded-[9px] bg-surface border flex items-center gap-2 transition-colors ${
                  scene === 1 && step === 'act'
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-border-hairline'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-ink-secondary shrink-0" />
                <span className="text-[12px] text-ink font-medium">
                  {typedQuery || (
                    <span className="text-ink-muted">Rechercher par nom ou e-mail…</span>
                  )}
                  {scene === 1 && step === 'act' && (
                    <span className="inline-block w-[1.5px] h-3.5 bg-primary align-middle ml-0.5 animate-pulse" />
                  )}
                </span>
              </div>

              {/* User Rows */}
              <div className="bg-surface border border-border-hairline rounded-[10px] divide-y divide-border-hairline/70 overflow-hidden">
                {visibleUsers.map((u) => {
                  const isBlocked = u.status === 'Suspendu';
                  const isTarget = u.name === 'Marc Dupont';
                  return (
                    <div
                      key={u.email}
                      className={`px-3 py-2.5 flex items-center justify-between gap-2 transition-colors duration-200 ${
                        isTarget && (scene === 2 || typedQuery.length > 0)
                          ? 'bg-primary-wash/40'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-primary-wash text-on-primary-wash text-[10.5px] font-bold flex items-center justify-center shrink-0">
                          {u.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-ink truncate">{u.name}</p>
                          <p className="text-[10.5px] text-ink-secondary truncate">{u.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-badge text-[10.5px] font-semibold transition-colors duration-200 ${
                            isBlocked
                              ? 'bg-danger-container text-on-danger-container'
                              : 'bg-success-container text-on-success-container'
                          }`}
                        >
                          {u.status}
                        </span>
                        <span
                          className={`w-7 h-7 rounded-[7px] border flex items-center justify-center transition-colors duration-200 ${
                            isBlocked
                              ? 'bg-success-container/80 border-success/30 text-on-success-container'
                              : 'bg-danger-container/80 border-danger/30 text-on-danger-container'
                          }`}
                        >
                          {isBlocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <LockOpen className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mini Live Audit Strip */}
              <div className="mt-auto bg-surface border border-border-hairline rounded-[10px] px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-ink font-medium truncate">
                  <Activity className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate">
                    {marcBlocked
                      ? 'Konrad Mdg a suspendu Marc Dupont (Actif → Suspendu)'
                      : 'Journal prêt · Synchronisation temps réel'}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-ink-secondary shrink-0">
                  {marcBlocked ? "à l'instant" : 'Live'}
                </span>
              </div>
            </div>
          )}

          {/* SCENE 3: ROLES & PERMISSIONS RBAC */}
          {scene === 3 && (
            <div key="scene-roles" className="animate-scene-in flex flex-col gap-3 h-full">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-bold text-ink">Rôles &amp; permissions</p>
                  <p className="text-[11px] text-ink-secondary">Contrôle RBAC temps réel</p>
                </div>
                <span className="px-2 py-0.5 rounded-badge bg-primary-wash text-on-primary-wash font-mono text-[10.5px] font-semibold">
                  {adminEditEnabled ? '6/6 droits' : '5/6 droits'}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {['Super admin', 'Admin', 'Support', 'Utilisateur'].map((r) => (
                  <div
                    key={r}
                    className={`px-2 py-1.5 rounded-[8px] border text-center text-[10.5px] font-semibold truncate ${
                      r === 'Admin'
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface text-ink-secondary border-border-hairline'
                    }`}
                  >
                    {r}
                  </div>
                ))}
              </div>

              <div className="flex-1 bg-surface border border-border-hairline rounded-[10px] divide-y divide-border-hairline/70 overflow-hidden">
                {[
                  { name: 'Voir les utilisateurs', on: true },
                  { name: 'Bloquer ou débloquer un compte', on: true },
                  { name: "Consulter le journal d'activité", on: true },
                  { name: 'Modifier les paramètres globaux', on: adminEditEnabled, highlight: true },
                ].map((perm) => (
                  <div
                    key={perm.name}
                    className={`px-3 py-2.5 flex items-center justify-between gap-2 ${
                      perm.highlight ? 'bg-primary-wash/35' : ''
                    }`}
                  >
                    <span className="text-[11.5px] font-semibold text-ink truncate">
                      {perm.name}
                    </span>
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors duration-200 shrink-0 ${
                        perm.on ? 'bg-primary justify-end' : 'bg-border-strong justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Animated Choreography Pointer Cursor */}
          <div
            aria-hidden="true"
            style={{
              left: `${cursor.x}%`,
              top: `${cursor.y}%`,
              transition:
                'left 720ms cubic-bezier(0.77, 0, 0.175, 1), top 720ms cubic-bezier(0.77, 0, 0.175, 1)',
            }}
            className="pointer-events-none absolute z-30"
          >
            {step === 'act' && (
              <span
                key={rippleKey}
                className="animate-click-ripple absolute left-1 top-1 w-7 h-7 rounded-full border-2 border-primary bg-primary/20"
              />
            )}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              className="drop-shadow-[0_3px_8px_rgba(15,23,42,0.35)]"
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

      {/* Bottom Video-Player Timeline Controls */}
      <div className="px-3.5 py-3 bg-surface-subtle border-t border-border-hairline flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] font-medium text-ink-secondary truncate">
            {currentScene.caption}
          </p>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Mettre en pause la démonstration' : 'Lancer la démonstration'}
            className="h-7 px-2.5 rounded-[7px] bg-surface border border-border-hairline text-[11.5px] font-semibold text-ink hover:bg-surface-muted transition-colors inline-flex items-center gap-1.5 shrink-0"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{playing ? 'Pause' : 'Lire'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {SCENES.map((s) => {
            const active = s.id === scene;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpTo(s.id)}
                className={`px-2.5 py-1.5 rounded-[7px] text-left transition-colors border ${
                  active
                    ? 'bg-primary-wash border-primary/35 text-on-primary-wash'
                    : 'bg-surface border-border-hairline text-ink-secondary hover:text-ink'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold truncate">{s.label}</span>
                  {active && <Check className="w-3 h-3 text-primary shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
