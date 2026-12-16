'use client';

import React from 'react';

function Bone({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-control bg-surface-muted ${className}`}
    />
  );
}

export function RolesContentSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Chargement des rôles">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Bone className="h-8 w-56" />
          <Bone className="h-4 w-80 max-w-full" />
        </div>
        <Bone className="h-10 w-40 rounded-control" />
      </div>

      {/* 4 role cards row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-surface border border-border-hairline rounded-card p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <Bone className="w-9 h-9 rounded-badge" />
              <Bone className="h-5 w-14 rounded-badge" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Bone className="h-4 w-24" />
              <Bone className="h-3 w-36 max-w-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Permission matrix card */}
      <div className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-border-hairline">
          <div className="flex items-center gap-3">
            <Bone className="w-10 h-10 rounded-badge" />
            <div className="flex flex-col gap-1.5">
              <Bone className="h-5 w-32" />
              <Bone className="h-3.5 w-60 max-w-full" />
            </div>
          </div>
          <Bone className="h-8 w-24 rounded-control hidden sm:block" />
        </div>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-4 py-2.5 border-b border-border-hairline/60 last:border-b-0"
          >
            <div className="flex flex-col gap-1.5 flex-1">
              <Bone className="h-4 w-48 max-w-[70%]" />
              <Bone className="h-3 w-72 max-w-[90%]" />
            </div>
            <Bone className="h-6 w-11 rounded-full shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardShellSkeleton({ pathname = '/' }: { pathname?: string }) {
  const isUsers = pathname.startsWith('/utilisateurs');
  const isJournal = pathname.startsWith('/journal');
  const isRoles = pathname.startsWith('/roles');
  const isSettings = pathname.startsWith('/parametres');

  return (
    <div
      className="min-h-dvh flex flex-col md:flex-row bg-background text-ink"
      aria-busy="true"
      aria-label="Chargement de l'interface"
    >
      {/* Left Sidebar Skeleton */}
      <aside className="hidden md:flex md:sticky md:top-0 md:h-dvh md:w-[72px] lg:w-[252px] bg-surface border-r border-border-hairline flex-col justify-between shrink-0 p-4 lg:p-6">
        <div className="flex flex-col gap-7">
          {/* Logo */}
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <Bone className="w-8 h-8 rounded-badge shrink-0" />
            <Bone className="hidden lg:block h-5 w-28" />
          </div>

          {/* Nav Group 1 */}
          <div className="flex flex-col gap-2">
            <Bone className="hidden lg:block h-3 w-16 mb-1" />
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-10 px-2.5 rounded-control flex items-center justify-center lg:justify-start gap-3"
              >
                <Bone className="w-5 h-5 rounded-[6px] shrink-0" />
                <Bone className={`hidden lg:block h-4 ${i === 0 ? 'w-28' : i === 1 ? 'w-24' : 'w-32'}`} />
              </div>
            ))}
          </div>

          {/* Nav Group 2 */}
          <div className="flex flex-col gap-2">
            <Bone className="hidden lg:block h-3 w-20 mb-1" />
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-10 px-2.5 rounded-control flex items-center justify-center lg:justify-start gap-3"
              >
                <Bone className="w-5 h-5 rounded-[6px] shrink-0" />
                <Bone className={`hidden lg:block h-4 ${i === 0 ? 'w-32' : 'w-24'}`} />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Admin Profile Skeleton */}
        <div className="pt-4 border-t border-border-hairline flex items-center justify-center lg:justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Bone className="w-9 h-9 rounded-full shrink-0" />
            <div className="hidden lg:flex flex-col gap-1.5">
              <Bone className="h-3.5 w-24" />
              <Bone className="h-3 w-16" />
            </div>
          </div>
          <Bone className="hidden lg:block w-8 h-8 rounded-control shrink-0" />
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Topbar Skeleton */}
        <header className="sticky top-0 z-20 h-16 bg-surface border-b border-border-hairline px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Bone className="w-7 h-7 rounded-badge md:hidden" />
            <Bone className="h-4 w-32 sm:w-44" />
          </div>

          <div className="flex items-center gap-2.5">
            <Bone className="hidden sm:block h-9 w-56 lg:w-64 rounded-control" />
            <Bone className="w-9 h-9 rounded-control" />
            <Bone className="hidden sm:block h-9 w-40 rounded-[9px]" />
          </div>
        </header>

        {/* Route-aware Body Skeleton */}
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-6 md:py-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10 flex flex-col gap-6">
          {isRoles ? (
            <RolesContentSkeleton />
          ) : isUsers ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <Bone className="h-8 w-44" />
                  <Bone className="h-4 w-72 max-w-full" />
                </div>
                <div className="flex items-center gap-2">
                  <Bone className="h-9 w-28 rounded-control" />
                  <Bone className="h-9 w-36 rounded-control" />
                </div>
              </div>

              <div className="bg-surface border border-border-hairline rounded-card p-4 flex flex-wrap items-center gap-3">
                <Bone className="h-10 flex-1 min-w-[200px]" />
                <Bone className="h-10 w-32" />
                <Bone className="h-10 w-32" />
                <Bone className="h-10 w-28" />
              </div>

              <div className="bg-surface border border-border-hairline rounded-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border-hairline bg-surface-subtle flex items-center gap-4">
                  <Bone className="h-3.5 w-28" />
                  <Bone className="h-3.5 w-32 hidden sm:block" />
                  <Bone className="h-3.5 w-20 ml-auto" />
                </div>
                {[0, 1, 2, 3, 4, 5, 6].map((row) => (
                  <div
                    key={row}
                    className="px-5 py-4 border-b border-border-hairline/70 last:border-b-0 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Bone className="w-9 h-9 rounded-full shrink-0" />
                      <div className="flex flex-col gap-1.5 flex-1 max-w-[220px]">
                        <Bone className="h-4 w-32" />
                        <Bone className="h-3 w-44 max-w-full" />
                      </div>
                    </div>
                    <Bone className="h-6 w-20 rounded-badge hidden sm:block" />
                    <Bone className="h-6 w-16 rounded-badge hidden md:block" />
                    <div className="flex items-center gap-2 shrink-0">
                      <Bone className="w-8 h-8 rounded-control" />
                      <Bone className="w-8 h-8 rounded-control" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : isJournal ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <Bone className="h-8 w-52" />
                  <Bone className="h-4 w-80 max-w-full" />
                </div>
                <div className="flex items-center gap-2">
                  <Bone className="h-9 w-36 rounded-control" />
                  <Bone className="h-9 w-28 rounded-control" />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4].map((pill) => (
                  <Bone key={pill} className="h-9 w-24 rounded-control" />
                ))}
              </div>

              <div className="bg-surface border border-border-hairline rounded-card divide-y divide-border-hairline/70">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="p-4 sm:px-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <Bone className="w-9 h-9 rounded-full shrink-0" />
                      <div className="flex flex-col gap-1.5 flex-1">
                        <Bone className="h-4 w-72 max-w-[85%]" />
                        <Bone className="h-3 w-52 max-w-[70%]" />
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-3 shrink-0">
                      <Bone className="h-6 w-20 rounded-badge" />
                      <Bone className="h-3.5 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : isSettings ? (
            <>
              <div className="flex flex-col gap-2">
                <Bone className="h-8 w-52" />
                <Bone className="h-4 w-80 max-w-full" />
              </div>

              {[0, 1].map((card) => (
                <div
                  key={card}
                  className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-5"
                >
                  <div className="flex flex-col gap-1.5 pb-3 border-b border-border-hairline">
                    <Bone className="h-5 w-44" />
                    <Bone className="h-3.5 w-72 max-w-full" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[0, 1, 2, 3].map((field) => (
                      <div key={field} className="flex flex-col gap-2">
                        <Bone className="h-3.5 w-28" />
                        <Bone className="h-10 w-full" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          ) : (
            /* Default Dashboard Overview Skeleton */
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <Bone className="h-8 w-48" />
                  <Bone className="h-4 w-72 max-w-full" />
                </div>
                <div className="flex items-center gap-2.5">
                  <Bone className="h-9 w-36 rounded-control" />
                  <Bone className="h-9 w-28 rounded-control" />
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((kpi) => (
                  <div
                    key={kpi}
                    className="bg-surface border border-border-hairline rounded-card p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <Bone className="w-9 h-9 rounded-badge" />
                      <Bone className="h-6 w-16 rounded-badge" />
                    </div>
                    <Bone className="h-3.5 w-28" />
                    <Bone className="h-8 w-24" />
                    <Bone className="h-3 w-36" />
                  </div>
                ))}
              </div>

              {/* Chart + Activity Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-5">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-1.5">
                      <Bone className="h-5 w-52" />
                      <Bone className="h-3.5 w-44" />
                    </div>
                    <Bone className="h-6 w-32 rounded-badge hidden sm:block" />
                  </div>
                  <div className="h-[230px] flex items-end justify-between gap-3 pt-6">
                    {[42, 65, 52, 78, 60, 88, 72, 95].map((pct, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <div
                          aria-hidden="true"
                          style={{ height: `${pct}%` }}
                          className="w-full animate-pulse rounded-t-[8px] bg-surface-muted"
                        />
                        <Bone className="h-2.5 w-8" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <Bone className="h-5 w-36" />
                    <Bone className="h-4 w-16" />
                  </div>
                  {[0, 1, 2, 3].map((a) => (
                    <div key={a} className="flex items-start gap-3 py-1.5">
                      <Bone className="w-8 h-8 rounded-full shrink-0" />
                      <div className="flex flex-col gap-1.5 flex-1">
                        <Bone className="h-3.5 w-full" />
                        <Bone className="h-3 w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Users Table Skeleton */}
              <div className="bg-surface border border-border-hairline rounded-card overflow-hidden">
                <div className="px-5 py-4 border-b border-border-hairline flex items-center justify-between">
                  <Bone className="h-5 w-44" />
                  <Bone className="h-4 w-32" />
                </div>
                {[0, 1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="px-5 py-3.5 border-b border-border-hairline/70 last:border-b-0 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Bone className="w-9 h-9 rounded-full shrink-0" />
                      <div className="flex flex-col gap-1.5">
                        <Bone className="h-4 w-28" />
                        <Bone className="h-3 w-40" />
                      </div>
                    </div>
                    <Bone className="h-6 w-16 rounded-badge hidden sm:block" />
                    <Bone className="h-6 w-16 rounded-badge hidden md:block" />
                    <div className="flex items-center gap-2">
                      <Bone className="w-8 h-8 rounded-control" />
                      <Bone className="w-8 h-8 rounded-control" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav Skeleton */}
      <nav
        aria-hidden="true"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-border-hairline px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] grid grid-cols-5 gap-2"
      >
        {[0, 1, 2, 3, 4].map((tab) => (
          <div key={tab} className="flex flex-col items-center gap-1 py-1">
            <Bone className="w-5 h-5 rounded-[6px]" />
            <Bone className="h-2.5 w-10" />
          </div>
        ))}
      </nav>
    </div>
  );
}

export function MemberSpaceSkeleton() {
  return (
    <div
      className="min-h-dvh bg-background text-ink flex flex-col"
      aria-busy="true"
      aria-label="Chargement de votre espace membre"
    >
      <header className="sticky top-0 z-20 bg-surface border-b border-border-hairline pt-[env(safe-area-inset-top)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bone className="w-8 h-8 rounded-badge" />
            <div className="flex flex-col gap-1">
              <Bone className="h-4 w-24" />
              <Bone className="h-3 w-20" />
            </div>
          </div>
          <Bone className="h-9 w-28 rounded-control" />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-5">
        <div className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex items-center gap-4">
          <Bone className="w-14 h-14 rounded-full shrink-0" />
          <div className="flex flex-col gap-2 flex-1">
            <Bone className="h-6 w-48" />
            <Bone className="h-3.5 w-56 max-w-full" />
            <div className="flex items-center gap-2 mt-1">
              <Bone className="h-5 w-16 rounded-badge" />
              <Bone className="h-5 w-20 rounded-badge" />
              <Bone className="h-5 w-24 rounded-badge" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((c) => (
            <div
              key={c}
              className="bg-surface border border-border-hairline rounded-card p-4 flex flex-col gap-2"
            >
              <Bone className="h-3.5 w-24" />
              <Bone className="h-6 w-28" />
              <Bone className="h-3 w-36" />
            </div>
          ))}
        </div>

        <div className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-4">
          <Bone className="h-5 w-44" />
          <Bone className="h-4 w-80 max-w-full" />
          <div className="flex items-center justify-between pt-2">
            <Bone className="h-4 w-48" />
            <Bone className="h-9 w-48 rounded-control" />
          </div>
        </div>

        <div className="bg-surface border border-border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-3">
          <Bone className="h-5 w-52" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-2">
              <div className="flex items-center gap-3 flex-1">
                <Bone className="w-5 h-5 rounded-full shrink-0" />
                <div className="flex flex-col gap-1.5 flex-1">
                  <Bone className="h-4 w-56 max-w-[80%]" />
                  <Bone className="h-3 w-40" />
                </div>
              </div>
              <Bone className="h-3 w-20" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <div
      className="min-h-dvh flex flex-col lg:grid lg:grid-cols-2 bg-background"
      aria-busy="true"
      aria-label="Chargement de la connexion"
    >
      <aside className="cobalt-grid-bg px-5 py-6 md:p-10 lg:p-12 flex flex-col justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-badge bg-white/15 animate-pulse" />
          <div className="h-5 w-28 rounded-control bg-white/15 animate-pulse" />
        </div>
        <div className="max-w-[420px] flex flex-col gap-3 lg:my-auto">
          <div className="h-9 w-4/5 rounded-control bg-white/15 animate-pulse" />
          <div className="h-4 w-full rounded-control bg-white/10 animate-pulse" />
          <div className="h-4 w-3/4 rounded-control bg-white/10 animate-pulse" />
        </div>
        <div className="hidden lg:block h-20 max-w-[380px] rounded-xl bg-white/10 animate-pulse" />
      </aside>

      <main className="flex-1 bg-background px-4 py-8 flex items-center justify-center">
        <div className="w-full max-w-[430px] bg-surface border border-border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
          <Bone className="h-11 w-full rounded-control" />
          <div className="flex flex-col gap-2">
            <Bone className="h-7 w-36" />
            <Bone className="h-4 w-60" />
          </div>
          <Bone className="h-[42px] w-full rounded-control" />
          <div className="flex flex-col gap-3.5 pt-1">
            <div className="flex flex-col gap-1.5">
              <Bone className="h-3.5 w-28" />
              <Bone className="h-[42px] w-full" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Bone className="h-3.5 w-24" />
              <Bone className="h-[42px] w-full" />
            </div>
            <Bone className="h-[42px] w-full mt-2 rounded-control" />
          </div>
        </div>
      </main>
    </div>
  );
}
