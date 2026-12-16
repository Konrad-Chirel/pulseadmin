'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  Headphones,
  KeyRound,
  Plus,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge, ToggleSwitch, formatFrNumber } from '@/components/ui/Badges';
import { RolesContentSkeleton } from '@/components/ui/PageSkeletons';
import { usePulseAdmin } from '@/context/PulseAdminContext';
import { PERMISSIONS_META } from '@/data/seedData';
import type { RoleItem } from '@/types/pulseadmin';

function renderRoleIcon(icon: RoleItem['icon']) {
  switch (icon) {
    case 'shield':
      return ShieldCheck;
    case 'users':
      return Users;
    case 'headphones':
      return Headphones;
    case 'key':
      return KeyRound;
    default:
      return User;
  }
}

export default function RolesPage() {
  const {
    roles,
    users,
    toggleRolePermission,
    createRole,
    renameRole,
    deleteRole,
  } = usePulseAdmin();

  const [selectedRoleId, setSelectedRoleId] = useState<string>('admin');
  const [activeSubTab, setActiveSubTab] = useState<'permissions' | 'membres'>('permissions');
  const [createOpen, setCreateOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null,
    [roles, selectedRoleId]
  );

  const membersForSelected = useMemo(
    () => (selectedRole ? users.filter((u) => u.roleId === selectedRole.id) : []),
    [users, selectedRole]
  );

  const enabledPermissionsCount = useMemo(
    () => (selectedRole ? Object.values(selectedRole.permissions).filter(Boolean).length : 0),
    [selectedRole]
  );

  const accountPerms = PERMISSIONS_META.filter((p) => p.group === 'Gestion des comptes');
  const platformPerms = PERMISSIONS_META.filter((p) => p.group === 'Plateforme');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    const createdId = await createRole(newRoleName, newRoleDesc);
    if (createdId) {
      setSelectedRoleId(createdId);
      setActiveSubTab('permissions');
    }
    setNewRoleName('');
    setNewRoleDesc('');
    setCreateOpen(false);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRole && renameValue.trim()) {
      renameRole(selectedRole.id, renameValue);
    }
    setEditingName(false);
  };

  if (!selectedRole) {
    return (
      <AppShell breadcrumbs={['Rôles & permissions']}>
        <RolesContentSkeleton />
      </AppShell>
    );
  }

  const SelectedIcon = renderRoleIcon(selectedRole.icon);
  const displayMemberCount = Math.max(selectedRole.baseMemberCount, membersForSelected.length);

  return (
    <AppShell breadcrumbs={['Rôles & permissions']}>
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] md:text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
            Rôles &amp; permissions
          </h1>
          <p className="text-[14px] font-medium text-ink-secondary">
            Sélectionnez un rôle pour voir ses membres et ajuster facilement ses droits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-control bg-primary text-on-primary text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover active:scale-[0.98] transition-all self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Créer un rôle</span>
        </button>
      </section>

      {/* TOP ROW: Horizontal 4-Column Role Selector Cards (2x2 compact grid on mobile) */}
      <section
        aria-label="Liste des rôles"
        className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5"
      >
        {roles.map((role) => {
          const isSelected = role.id === selectedRole.id;
          const Icon = renderRoleIcon(role.icon);
          const permCount = Object.values(role.permissions).filter(Boolean).length;
          const roleMembers = users.filter((u) => u.roleId === role.id).length;
          const totalForRole = Math.max(role.baseMemberCount, roleMembers);

          return (
            <button
              key={role.id}
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              onClick={() => {
                setSelectedRoleId(role.id);
                setEditingName(false);
              }}
              className={`text-left p-3 sm:p-4 rounded-xl transition-all flex flex-col justify-between gap-2.5 sm:gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isSelected
                  ? 'border-2 border-primary bg-primary-wash/50 dark:bg-primary-wash/40 shadow-card'
                  : 'border border-border-hairline bg-surface hover:border-border-hover shadow-card'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-primary-wash text-primary'
                      : 'bg-surface-muted text-ink-secondary'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.6} />
                </span>

                {role.isSystem ? (
                  <span className="px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary text-[11px] font-semibold">
                    Verrouillé
                  </span>
                ) : role.isDefault ? (
                  <span className="px-2 py-0.5 rounded-badge bg-surface-muted text-ink-secondary text-[11px] font-semibold">
                    Par défaut
                  </span>
                ) : (
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-primary text-on-primary'
                        : 'border border-border-strong bg-surface text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3" strokeWidth={2.5} />
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-[14px] font-semibold text-ink">{role.name}</span>
                <span className="text-[12px] font-medium text-ink-secondary tabular-nums">
                  {formatFrNumber(totalForRole)} membre{totalForRole > 1 ? 's' : ''} ·{' '}
                  {role.isSystem
                    ? 'Tous les droits'
                    : role.isDefault
                      ? 'App uniquement'
                      : `${permCount}/6 droits`}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* BOTTOM FULL-WIDTH CARD: Selected Role Detail + 2-Column Explained Permissions */}
      <section
        aria-label={`Détails du rôle ${selectedRole.name}`}
        className="bg-surface border border-border-hairline rounded-card shadow-card overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-5 border-b border-border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-10 h-10 rounded-lg bg-primary-wash text-primary flex items-center justify-center shrink-0">
              <SelectedIcon className="w-5 h-5" strokeWidth={1.6} />
            </span>
            <div className="flex flex-col gap-0.5">
              {editingName ? (
                <form onSubmit={handleRenameSubmit} className="flex flex-wrap items-center gap-2">
                  <input
                    autoFocus
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    className="h-9 px-2.5 rounded-control border border-primary text-[14px] font-semibold text-ink focus:outline-none min-w-[140px] flex-1 sm:flex-none"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-control bg-primary text-white text-[12px] font-semibold"
                  >
                    Valider
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="h-9 px-2 text-[12px] text-ink-secondary"
                  >
                    Annuler
                  </button>
                </form>
              ) : (
                <h2 className="text-[16px] font-semibold text-ink">{selectedRole.name}</h2>
              )}
              <p className="text-[13px] text-ink-secondary">{selectedRole.description}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 shrink-0 w-full lg:w-auto">
            {!selectedRole.isSystem && !editingName && (
              <button
                type="button"
                onClick={() => {
                  setRenameValue(selectedRole.name);
                  setEditingName(true);
                }}
                className="h-9 px-3.5 rounded-control bg-surface border border-border-strong text-[13px] font-semibold text-ink hover:bg-surface-subtle transition-colors self-start sm:self-auto"
              >
                Modifier le nom
              </button>
            )}

            <div
              role="tablist"
              aria-label="Vues du rôle"
              className="grid grid-cols-2 sm:inline-flex items-center p-0.5 rounded-control bg-surface-muted border border-border-hairline w-full sm:w-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeSubTab === 'permissions'}
                onClick={() => setActiveSubTab('permissions')}
                className={`px-3 py-1.5 sm:py-1 rounded-[7px] text-[13px] whitespace-nowrap transition-colors ${
                  activeSubTab === 'permissions'
                    ? 'bg-surface text-ink font-semibold shadow-card'
                    : 'text-ink-secondary hover:text-ink font-medium'
                }`}
              >
                Permissions ({enabledPermissionsCount}/6)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSubTab === 'membres'}
                onClick={() => setActiveSubTab('membres')}
                className={`px-3 py-1.5 sm:py-1 rounded-[7px] text-[13px] whitespace-nowrap transition-colors ${
                  activeSubTab === 'membres'
                    ? 'bg-surface text-ink font-semibold shadow-card'
                    : 'text-ink-secondary hover:text-ink font-medium'
                }`}
              >
                Membres ({formatFrNumber(displayMemberCount)})
              </button>
            </div>
          </div>
        </div>

        {/* Sleek Members Preview Strip */}
        <div className="px-5 py-2.5 bg-surface-subtle border-b border-border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center -space-x-2 shrink-0">
              {(membersForSelected.length > 0
                ? membersForSelected.slice(0, 4).map((m) => m.initials)
                : selectedRole.id === 'super_admin'
                  ? ['KB']
                  : ['NL']
              ).map((init, i) => (
                <span
                  key={`${init}-${i}`}
                  className="w-7 h-7 rounded-full bg-primary-wash text-on-primary-wash border-2 border-surface flex items-center justify-center text-[10px] font-semibold"
                >
                  {init}
                </span>
              ))}
            </div>
            <span className="text-[13px] text-ink-secondary truncate">
              {selectedRole.id === 'super_admin' ? (
                <>
                  <strong className="font-semibold text-ink">Konrad B.</strong> possède ce rôle
                  système verrouillé
                </>
              ) : membersForSelected.length > 0 ? (
                <>
                  <strong className="font-semibold text-ink">{membersForSelected[0].name}</strong>
                  {membersForSelected[1] && (
                    <>
                      ,{' '}
                      <strong className="font-semibold text-ink">
                        {membersForSelected[1].name}
                      </strong>
                    </>
                  )}
                  {displayMemberCount > 2 &&
                    ` et ${formatFrNumber(displayMemberCount - 2)} autres ont ce rôle`}
                </>
              ) : (
                'Aucun membre assigné pour le moment'
              )}
            </span>
          </div>

          <Link
            href={`/utilisateurs?role=${selectedRole.id}`}
            className="text-[13px] font-semibold text-primary hover:underline whitespace-nowrap"
          >
            Gérer les membres →
          </Link>
        </div>

        {/* Body: 2-Column Permissions Grid OR Members List */}
        {activeSubTab === 'permissions' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
            {/* Left Column: Gestion des comptes */}
            <div className="flex flex-col">
              <div className="px-5 py-2 bg-surface-subtle border-b border-border-hairline">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-secondary">
                  Gestion des comptes
                </span>
              </div>
              <div className="divide-y divide-border-hairline">
                {accountPerms.map((perm) => (
                  <div
                    key={perm.key}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-subtle/50 transition-colors"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-semibold text-ink">{perm.title}</span>
                      <span className="text-[12px] text-ink-secondary">{perm.description}</span>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(selectedRole.permissions[perm.key])}
                      disabled={Boolean(selectedRole.isSystem)}
                      onChange={() => toggleRolePermission(selectedRole.id, perm.key)}
                      ariaLabel={perm.title}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Plateforme */}
            <div className="flex flex-col">
              <div className="px-5 py-2 bg-surface-subtle border-b border-border-hairline">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-secondary">
                  Plateforme
                </span>
              </div>
              <div className="divide-y divide-border-hairline">
                {platformPerms.map((perm) => (
                  <div
                    key={perm.key}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-subtle/50 transition-colors"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-semibold text-ink">{perm.title}</span>
                      <span className="text-[12px] text-ink-secondary">{perm.description}</span>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(selectedRole.permissions[perm.key])}
                      disabled={Boolean(selectedRole.isSystem)}
                      onChange={() => toggleRolePermission(selectedRole.id, perm.key)}
                      ariaLabel={perm.title}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border-hairline">
            {membersForSelected.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-ink-secondary">
                {selectedRole.id === 'super_admin'
                  ? 'Konrad B. (konrad@novalearn.fr) est le Super administrateur principal.'
                  : 'Aucun membre affiché dans cet échantillon pour ce rôle.'}
              </div>
            ) : (
              membersForSelected.map((m) => (
                <div
                  key={m.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-subtle"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-primary-wash text-on-primary-wash text-[12px] font-semibold flex items-center justify-center shrink-0">
                      {m.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink truncate">{m.name}</p>
                      <p className="text-[12px] text-ink-secondary truncate">{m.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={m.status} />
                    <Link
                      href={`/utilisateurs?user=${m.id}`}
                      className="text-[13px] font-semibold text-primary hover:underline"
                    >
                      Voir
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3.5 bg-surface-subtle border-t border-border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
            <span className="text-[13px] font-medium text-on-success-container">
              {selectedRole.isSystem
                ? 'Rôle système protégé — tous les droits restent actifs'
                : 'Modifications enregistrées automatiquement'}
            </span>
          </div>

          {!selectedRole.isSystem && !selectedRole.isDefault && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="text-[13px] font-semibold text-danger hover:underline"
            >
              Supprimer ce rôle
            </button>
          )}
        </div>
      </section>

      {/* Modal: Confirmation suppression de rôle */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDeleteOpen(false)}
        >
          <div
            className="w-full max-w-[400px] bg-surface border border-border-hairline rounded-card p-6 shadow-elevated flex flex-col items-center text-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="w-12 h-12 rounded-full bg-danger-container text-danger flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-[17px] font-bold text-ink">
                Supprimer le rôle « {selectedRole.name} » ?
              </h3>
              <p className="text-[13px] text-ink-secondary mt-1">
                Les membres qui possèdent ce rôle seront automatiquement réassignés au rôle{' '}
                <strong className="font-semibold text-ink">Utilisateur</strong>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="h-10 rounded-control border border-border-strong text-[14px] font-semibold text-ink hover:bg-surface-subtle"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const toDelete = selectedRole.id;
                  setConfirmDeleteOpen(false);
                  setSelectedRoleId('admin');
                  deleteRole(toDelete);
                }}
                className="h-10 rounded-control bg-danger text-white text-[14px] font-semibold hover:bg-danger/90"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Créer un rôle */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-[420px] bg-surface border border-border-hairline rounded-card shadow-elevated overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-ink">Créer un nouveau rôle</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-control inline-flex items-center justify-center text-ink-secondary hover:bg-surface-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-role-name" className="text-[12px] font-semibold text-ink">
                  Nom du rôle
                </label>
                <input
                  id="new-role-name"
                  required
                  type="text"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Ex. : Modérateur, Comptable…"
                  className="h-10 px-3 rounded-control border border-border-strong text-[14px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-role-desc" className="text-[12px] font-semibold text-ink">
                  Description courte
                </label>
                <input
                  id="new-role-desc"
                  type="text"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Ex. : Consulte les rapports et modère les comptes."
                  className="h-10 px-3 rounded-control border border-border-strong text-[14px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-10 rounded-control border border-border-strong text-[14px] font-semibold text-ink hover:bg-surface-subtle"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-control bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover"
                >
                  Créer le rôle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
