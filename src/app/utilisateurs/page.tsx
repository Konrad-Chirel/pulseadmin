'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Eye,
  Lock,
  LockOpen,
  RotateCcw,
  Search,
  UserPlus,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { UserProfileDrawer } from '@/components/users/UserProfileDrawer';
import { ConfirmSuspendModal } from '@/components/modals/ConfirmSuspendModal';
import { RoleBadge, StatusBadge, formatFrNumber } from '@/components/ui/Badges';
import { SelectMenu } from '@/components/ui/SelectMenu';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import type { PlatformUser, UserPlan, UserStatus } from '@/types/pulseadmin';

type SortKey = 'name' | 'roleLabel' | 'status' | 'registeredIso' | 'lastActiveMinutes' | 'plan';

const PAGE_SIZE = 8;

function UtilisateursContent() {
  const searchParams = useSearchParams();
  const {
    users,
    roles,
    totalUsersDisplayCount,
    setInviteModalOpen,
    toggleUserLock,
    bulkUpdateStatus,
    bulkChangeRole,
    exportUsersCsv,
  } = usePulseAdmin();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tous' | UserStatus>('Tous');
  const [roleFilter, setRoleFilter] = useState<string>('Tous');
  const [planFilter, setPlanFilter] = useState<'Tous' | UserPlan>('Tous');
  const [sortKey, setSortKey] = useState<SortKey>('registeredIso');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkRoleTarget, setBulkRoleTarget] = useState<string>('');
  const [page, setPage] = useState(1);
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null);
  const [confirmUser, setConfirmUser] = useState<PlatformUser | null>(null);

  useEffect(() => {
    const statutParam = searchParams.get('statut');
    if (
      statutParam === 'Actif' ||
      statutParam === 'Suspendu' ||
      statutParam === 'En attente' ||
      statutParam === 'Invité'
    ) {
      setStatusFilter(statutParam);
    }
    const roleParam = searchParams.get('role');
    if (roleParam) setRoleFilter(roleParam);
    const userParam = searchParams.get('user');
    if (userParam) setDrawerUserId(userParam);
  }, [searchParams]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = users.filter((u) => {
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter !== 'Tous' && u.status !== statusFilter) return false;
      if (roleFilter !== 'Tous' && u.roleId !== roleFilter) return false;
      if (planFilter !== 'Tous' && u.plan !== planFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv), 'fr')
        : String(bv).localeCompare(String(av), 'fr');
    });
  }, [users, query, statusFilter, roleFilter, planFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'registeredIso' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ChevronsUpDown className="w-3.5 h-3.5 text-ink-muted shrink-0" strokeWidth={1.6} />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={2} />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={2} />
    );
  };

  const allOnPageSelected =
    paginatedUsers.length > 0 && paginatedUsers.every((u) => selectedIds.includes(u.id));

  const toggleSelectAllPage = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !paginatedUsers.some((u) => u.id === id)));
    } else {
      const next = new Set([...selectedIds, ...paginatedUsers.map((u) => u.id)]);
      setSelectedIds(Array.from(next));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('Tous');
    setRoleFilter('Tous');
    setPlanFilter('Tous');
    setPage(1);
  };

  const hasFilters =
    query.trim() !== '' || statusFilter !== 'Tous' || roleFilter !== 'Tous' || planFilter !== 'Tous';

  const drawerUser = drawerUserId ? users.find((u) => u.id === drawerUserId) ?? null : null;

  return (
    <AppShell breadcrumbs={['Utilisateurs']} showTopInviteButton={false}>
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
              Utilisateurs
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-surface-muted border border-border-hairline font-mono text-[12px] font-medium text-ink-secondary tabular-nums">
              {formatFrNumber(totalUsersDisplayCount)}
            </span>
          </div>
          <p className="text-[14px] font-medium text-ink-secondary">
            Gérez les comptes, les rôles et les accès en un clic.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => exportUsersCsv(filteredUsers)}
            className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 rounded-[9px] bg-surface text-ink text-[13px] font-semibold border border-border-strong hover:bg-surface-subtle hover:border-border-hover active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-ink-secondary shrink-0" strokeWidth={1.75} />
            <span>Exporter CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setInviteModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 rounded-[9px] bg-primary text-on-primary text-[13px] font-semibold tracking-[-0.01em] border border-primary-hover/40 shadow-[0_1px_2px_rgba(30,58,138,0.22),inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-primary-hover hover:shadow-[0_2px_6px_rgba(30,58,138,0.28),inset_0_1px_0_rgba(255,255,255,0.18)] active:bg-primary-pressed active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span className="sm:hidden">Inviter</span>
            <span className="hidden sm:inline">Inviter un utilisateur</span>
          </button>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section
        aria-label="Filtres utilisateurs"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-surface border border-border-hairline rounded-card p-3.5 sm:p-4 shadow-card"
      >
        <div className="relative flex-1 min-w-0 lg:min-w-[220px]">
          <Search
            className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher par nom, e-mail…"
            className="w-full h-10 pl-9 pr-3 rounded-control bg-surface-subtle border border-border-hairline text-[13px] font-medium text-ink placeholder:text-ink-secondary focus:bg-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
          <SelectMenu
            ariaLabel="Filtrer par statut"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val as 'Tous' | UserStatus);
              setPage(1);
            }}
            className="w-full sm:w-[146px]"
            options={[
              { value: 'Tous', label: 'Statut : Tous' },
              { value: 'Actif', label: 'Actif' },
              { value: 'Suspendu', label: 'Suspendu' },
              { value: 'En attente', label: 'En attente' },
              { value: 'Invité', label: 'Invité' },
            ]}
          />

          <SelectMenu
            ariaLabel="Filtrer par rôle"
            value={roleFilter}
            onChange={(val) => {
              setRoleFilter(val);
              setPage(1);
            }}
            className="w-full sm:w-[144px]"
            align="right"
            options={[
              { value: 'Tous', label: 'Rôle : Tous' },
              ...roles.map((r) => ({ value: r.id, label: r.name })),
            ]}
          />

          <SelectMenu
            ariaLabel="Filtrer par plan"
            value={planFilter}
            onChange={(val) => {
              setPlanFilter(val as 'Tous' | UserPlan);
              setPage(1);
            }}
            className={`w-full sm:w-[132px] ${hasFilters ? '' : 'col-span-2 sm:col-span-1'}`}
            options={[
              { value: 'Tous', label: 'Plan : Tous' },
              { value: 'Team', label: 'Team' },
              { value: 'Pro', label: 'Pro' },
              { value: 'Free', label: 'Free' },
            ]}
          />

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-control border border-primary/25 bg-primary-wash/50 sm:border-transparent sm:bg-transparent text-[13px] font-semibold text-primary hover:bg-primary-wash/60 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
          )}
        </div>
      </section>

      {/* Bulk Action Bar (appears dynamically when rows are checked) */}
      {selectedIds.length > 0 && (
        <section
          aria-label="Actions groupées"
          className="bg-primary-wash border border-primary/20 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <span className="text-[13px] font-semibold text-on-primary-wash">
            {selectedIds.length} utilisateur{selectedIds.length > 1 ? 's' : ''} sélectionné
            {selectedIds.length > 1 ? 's' : ''}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                bulkUpdateStatus(selectedIds, 'Actif');
                setSelectedIds([]);
              }}
              className="h-8 px-3 rounded-control bg-success-container text-on-success-container text-[13px] font-semibold hover:bg-success hover:text-white transition-colors"
            >
              Activer
            </button>
            <button
              type="button"
              onClick={() => {
                bulkUpdateStatus(selectedIds, 'Suspendu');
                setSelectedIds([]);
              }}
              className="h-8 px-3 rounded-control bg-surface border border-border-danger text-danger text-[13px] font-semibold hover:bg-danger hover:text-white transition-colors"
            >
              Désactiver
            </button>
            <SelectMenu
              ariaLabel="Changer le rôle de la sélection"
              value={bulkRoleTarget}
              placeholder="Changer le rôle…"
              onChange={(val) => {
                if (val) {
                  bulkChangeRole(selectedIds, val);
                  setSelectedIds([]);
                  setBulkRoleTarget('');
                }
              }}
              className="w-[164px]"
              buttonClassName="h-8 px-2.5 bg-surface border-border-strong"
              options={roles
                .filter((r) => !r.isSystem)
                .map((r) => ({ value: r.id, label: `Passer ${r.name}` }))}
            />
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="h-8 px-2.5 text-[13px] font-semibold text-primary hover:underline"
            >
              Annuler
            </button>
          </div>
        </section>
      )}

      {/* Desktop & Tablet Sortable Table */}
      <section className="hidden md:block bg-surface border border-border-hairline rounded-card overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-subtle border-b border-border-hairline">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    aria-label="Tout sélectionner sur cette page"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAllPage}
                    className="w-4 h-4 rounded-[4px] border-border-strong accent-primary cursor-pointer"
                  />
                </th>
                {(
                  [
                    { key: 'name', label: 'Utilisateur', cls: '' },
                    { key: 'roleLabel', label: 'Rôle', cls: '' },
                    { key: 'status', label: 'Statut', cls: '' },
                    { key: 'registeredIso', label: 'Inscription', cls: 'hidden lg:table-cell' },
                    {
                      key: 'lastActiveMinutes',
                      label: 'Dernière activité',
                      cls: 'hidden xl:table-cell',
                    },
                    { key: 'plan', label: 'Plan', cls: '' },
                  ] as { key: SortKey; label: string; cls: string }[]
                ).map((col) => (
                  <th key={col.key} className={`py-3 px-3 ${col.cls}`}>
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1.5 text-[12px] font-semibold transition-colors hover:text-ink ${
                        sortKey === col.key ? 'text-primary' : 'text-ink-secondary'
                      }`}
                    >
                      <span>{col.label}</span>
                      {renderSortIcon(col.key)}
                    </button>
                  </th>
                ))}
                <th className="py-3 pl-3 pr-4 text-right text-[12px] font-semibold text-ink-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center">
                    <p className="text-[14px] font-semibold text-ink">Aucun utilisateur trouvé</p>
                    <p className="text-[13px] text-ink-secondary mt-1">
                      Essayez d&apos;élargir votre recherche ou de réinitialiser les filtres.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => {
                  const isChecked = selectedIds.includes(user.id);
                  const suspended = user.status === 'Suspendu';
                  return (
                    <tr
                      key={user.id}
                      className={`h-14 transition-colors duration-150 ${
                        isChecked ? 'bg-primary-wash/45' : 'hover:bg-surface-subtle'
                      }`}
                    >
                      <td className="pl-4 pr-2">
                        <input
                          type="checkbox"
                          aria-label={`Sélectionner ${user.name}`}
                          checked={isChecked}
                          onChange={() => toggleSelectOne(user.id)}
                          className="w-4 h-4 rounded-[4px] border-border-strong accent-primary cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => setDrawerUserId(user.id)}
                          className="flex items-center gap-3 text-left group min-w-0"
                        >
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
                            <p className="text-[14px] font-semibold text-ink group-hover:text-primary transition-colors truncate">
                              {user.name}
                            </p>
                            <p className="text-[12px] text-ink-secondary truncate">{user.email}</p>
                          </div>
                        </button>
                      </td>
                      <td className="px-3 py-2.5">
                        <RoleBadge roleLabel={user.roleLabel} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={user.status} />
                      </td>
                      <td className="px-3 py-2.5 hidden lg:table-cell font-mono text-[12px] text-ink-secondary tabular-nums">
                        {user.registeredAt}
                      </td>
                      <td className="px-3 py-2.5 hidden xl:table-cell text-[13px] text-ink-secondary whitespace-nowrap">
                        {user.lastActive}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary text-[12px] font-semibold">
                          {user.plan}
                        </span>
                      </td>
                      <td className="pl-3 pr-4 py-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmUser(user)}
                            title={suspended ? 'Débloquer le compte' : 'Bloquer le compte'}
                            aria-label={
                              suspended
                                ? `Débloquer ${user.name}`
                                : `Bloquer ${user.name}`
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
                            onClick={() => setDrawerUserId(user.id)}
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
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-surface-subtle border-t border-border-hairline">
          <span className="text-[13px] font-medium text-ink-secondary tabular-nums">
            {filteredUsers.length === 0
              ? '0 résultat'
              : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                  currentPage * PAGE_SIZE,
                  filteredUsers.length
                )} sur ${filteredUsers.length} comptes affichés (${formatFrNumber(
                  totalUsersDisplayCount
                )} au total)`}
          </span>
          <nav aria-label="Pagination" className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Page précédente"
              className="w-8 h-8 rounded-[8px] border border-border-hairline bg-surface text-ink-secondary inline-flex items-center justify-center hover:bg-surface-subtle disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
              <button
                key={pNum}
                type="button"
                aria-current={pNum === currentPage ? 'page' : undefined}
                onClick={() => setPage(pNum)}
                className={`w-8 h-8 rounded-[8px] text-[13px] font-semibold tabular-nums inline-flex items-center justify-center transition-colors ${
                  pNum === currentPage
                    ? 'bg-primary text-on-primary'
                    : 'border border-border-hairline bg-surface text-ink hover:bg-surface-subtle'
                }`}
              >
                {pNum}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Page suivante"
              className="w-8 h-8 rounded-[8px] border border-border-hairline bg-surface text-ink-secondary inline-flex items-center justify-center hover:bg-surface-subtle disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </nav>
        </footer>
      </section>

      {/* Mobile Stacked User Cards (<768px) */}
      <section className="md:hidden flex flex-col gap-3">
        {paginatedUsers.length === 0 ? (
          <div className="bg-surface border border-border-hairline rounded-card p-8 text-center shadow-card flex flex-col items-center gap-2">
            <p className="text-[14px] font-semibold text-ink">Aucun utilisateur trouvé</p>
            <p className="text-[13px] text-ink-secondary">
              Essayez d&apos;élargir votre recherche ou de réinitialiser les filtres.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-1 h-9 px-3.5 rounded-control bg-surface-subtle border border-border-strong text-[13px] font-semibold text-ink"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        ) : (
          <>
            {paginatedUsers.map((user) => {
              const suspended = user.status === 'Suspendu';
              return (
                <div
                  key={user.id}
                  className="bg-surface border border-border-hairline rounded-card p-3.5 shadow-card flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setDrawerUserId(user.id)}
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
                        <span className="px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary text-[11px] font-semibold">
                          {user.plan}
                        </span>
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
                      onClick={() => setDrawerUserId(user.id)}
                      aria-label="Voir le profil"
                      className="w-10 h-10 rounded-control border border-border-hairline bg-surface text-ink-secondary active:bg-surface-muted inline-flex items-center justify-center transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Mobile Pagination Footer */}
            {totalPages > 1 && (
              <nav
                aria-label="Pagination mobile utilisateurs"
                className="bg-surface border border-border-hairline rounded-card px-3.5 py-3 shadow-card flex items-center justify-between gap-2"
              >
                <span className="text-[12px] font-medium text-ink-secondary tabular-nums">
                  {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredUsers.length)} sur{' '}
                  {filteredUsers.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Page précédente"
                    className="h-9 px-2.5 rounded-control border border-border-hairline bg-surface text-[12px] font-semibold text-ink inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Préc.</span>
                  </button>
                  <span className="px-2 font-mono text-[12px] font-semibold text-ink tabular-nums">
                    {currentPage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Page suivante"
                    className="h-9 px-2.5 rounded-control border border-border-hairline bg-surface text-[12px] font-semibold text-ink inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <span>Suiv.</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>

      <UserProfileDrawer
        user={drawerUser}
        onClose={() => setDrawerUserId(null)}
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

export default function UtilisateursPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <UtilisateursContent />
    </Suspense>
  );
}
