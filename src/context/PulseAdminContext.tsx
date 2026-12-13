'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_SETTINGS } from '@/data/seedData';
import type {
  ActivityLog,
  AdminProfile,
  PermissionKey,
  PlatformSettings,
  PlatformUser,
  RoleId,
  RoleItem,
  SecurityAlert,
  ToastMessage,
  UserPlan,
  UserStatus,
} from '@/types/pulseadmin';

interface ServerStatePayload {
  users: PlatformUser[];
  roles: RoleItem[];
  logs: ActivityLog[];
  alerts: SecurityAlert[];
  settings: PlatformSettings;
  notifAllRead: boolean;
}

export interface EmailApiResult {
  delivered: boolean;
  simulated?: boolean;
  provider: 'resend' | 'none';
  messageId?: string;
  warning?: string;
}

export interface ActionResponse {
  ok: boolean;
  error?: string;
  message?: string;
  pendingApproval?: boolean;
  hasBackofficeAccess?: boolean;
  emailResult?: EmailApiResult;
  acceptUrl?: string;
  magicUrl?: string;
  resetUrl?: string;
  roleId?: RoleId;
}

const DEFAULT_PERMISSIONS: Record<PermissionKey, boolean> = {
  view_users: false,
  toggle_user_status: false,
  change_roles: false,
  view_audit_logs: false,
  export_csv: false,
  edit_settings: false,
};

interface PulseAdminContextValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  hasBackofficeAccess: boolean;
  isSuperAdmin: boolean;
  permissions: Record<PermissionKey, boolean>;
  memberProfile: PlatformUser | null;
  emailConfigured: boolean;
  googleOAuthConfigured: boolean;
  storageBackend: 'supabase' | 'file' | 'memory';
  admin: AdminProfile;
  users: PlatformUser[];
  roles: RoleItem[];
  logs: ActivityLog[];
  alerts: SecurityAlert[];
  settings: PlatformSettings;
  notifAllRead: boolean;
  markAllNotificationsRead: () => Promise<void>;
  toasts: ToastMessage[];
  inviteModalOpen: boolean;
  setInviteModalOpen: (open: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  login: (
    email?: string,
    options?: { password?: string; remember?: boolean; method?: 'password' | 'magic' }
  ) => Promise<ActionResponse>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    remember?: boolean;
  }) => Promise<ActionResponse>;
  logout: () => Promise<void>;
  requestAdminPasswordReset: (email: string) => Promise<ActionResponse>;
  pushToast: (message: string, options?: Omit<ToastMessage, 'id' | 'message'>) => void;
  dismissToast: (id: string) => void;
  toggleUserLock: (userId: string, reason?: string) => Promise<void>;
  approveUser: (userId: string) => Promise<void>;
  changeUserPlan: (userId: string, plan: UserPlan) => Promise<void>;
  sendUserEmail: (userId: string, subject: string, body: string) => Promise<ActionResponse>;
  sendPasswordReset: (userId: string) => Promise<ActionResponse>;
  bulkUpdateStatus: (userIds: string[], status: UserStatus) => Promise<void>;
  changeUserRole: (userId: string, roleId: RoleId, reason?: string) => Promise<void>;
  bulkChangeRole: (userIds: string[], roleId: RoleId) => Promise<void>;
  inviteUser: (payload: {
    name: string;
    email: string;
    roleId: RoleId;
    plan: UserPlan;
  }) => Promise<ActionResponse>;
  toggleRolePermission: (roleId: RoleId, permission: PermissionKey) => Promise<void>;
  createRole: (name: string, description: string) => Promise<RoleId | null>;
  renameRole: (roleId: RoleId, name: string) => Promise<void>;
  deleteRole: (roleId: RoleId) => Promise<void>;
  resolveAlert: (alertId: string, suspendAccount: boolean) => Promise<void>;
  updateSettings: (patch: Partial<PlatformSettings>, logSummary?: string) => Promise<void>;
  regenerateApiKey: () => Promise<string | null>;
  resetDemoStats: () => Promise<void>;
  exportUsersCsv: (subset?: PlatformUser[]) => void;
  exportLogsCsv: (subset?: ActivityLog[]) => void;
  exportFullBackup: () => Promise<void>;
  refreshState: () => Promise<void>;
  totalUsersDisplayCount: number;
}

const DEFAULT_ADMIN: AdminProfile = {
  name: 'Administrateur',
  initials: 'AD',
  email: '',
  role: 'Utilisateur',
};

const PulseAdminContext = createContext<PulseAdminContextValue | null>(null);

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escapeCell = (val: string) => {
    const cleaned = val.replace(/\r/g, ' ');
    const safe = /^[\s\u0000-\u001F]*[=+\-@]/.test(cleaned) ? `'${cleaned}` : cleaned;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(escapeCell).join(';'),
    ...rows.map((r) => r.map(escapeCell).join(';')),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function PulseAdminProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasBackofficeAccess, setHasBackofficeAccess] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [permissions, setPermissions] = useState<Record<PermissionKey, boolean>>(DEFAULT_PERMISSIONS);
  const [memberProfile, setMemberProfile] = useState<PlatformUser | null>(null);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [storageBackend, setStorageBackend] = useState<'supabase' | 'file' | 'memory'>('file');
  const [admin, setAdmin] = useState<AdminProfile>(DEFAULT_ADMIN);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(INITIAL_SETTINGS);
  const [notifAllRead, setNotifAllRead] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const applyServerState = useCallback((state?: ServerStatePayload) => {
    if (!state) return;
    if (Array.isArray(state.users)) setUsers(state.users);
    if (Array.isArray(state.roles)) setRoles(state.roles);
    if (Array.isArray(state.logs)) setLogs(state.logs);
    if (Array.isArray(state.alerts)) setAlerts(state.alerts);
    if (state.settings) setSettings(state.settings);
    if (typeof state.notifAllRead === 'boolean') setNotifAllRead(state.notifAllRead);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setIsAuthenticated(Boolean(data.authenticated));
      setHasBackofficeAccess(Boolean(data.hasBackofficeAccess));
      setIsSuperAdmin(Boolean(data.isSuperAdmin));
      setPermissions(data.permissions || DEFAULT_PERMISSIONS);
      setMemberProfile(data.memberProfile || null);
      if (data.admin) setAdmin(data.admin);
      if (data.state) {
        applyServerState(data.state);
      } else if (data.publicSettings) {
        setSettings((prev) => ({
          ...prev,
          productName: data.publicSettings.productName ?? prev.productName,
          supportEmail: data.publicSettings.supportEmail ?? prev.supportEmail,
          accessMode: data.publicSettings.accessMode ?? prev.accessMode,
          authMethods: data.publicSettings.authMethods ?? prev.authMethods,
          restrictDomains: data.publicSettings.restrictDomains ?? prev.restrictDomains,
          allowedDomains: data.publicSettings.allowedDomains ?? prev.allowedDomains,
          maintenanceMode: data.publicSettings.maintenanceMode ?? prev.maintenanceMode,
          security: {
            ...prev.security,
            enforceStrongPassword:
              data.publicSettings.enforceStrongPassword ?? prev.security.enforceStrongPassword,
          },
        }));
      }
      if (data.meta) {
        setEmailConfigured(Boolean(data.meta.emailConfigured));
        setGoogleOAuthConfigured(Boolean(data.meta.googleOAuthConfigured));
        if (data.meta.storageBackend) setStorageBackend(data.meta.storageBackend);
      }
    } catch {
      // Keep current state if offline
    } finally {
      setHydrated(true);
    }
  }, [applyServerState]);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, options?: Omit<ToastMessage, 'id' | 'message'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, ...options }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5500);
    },
    []
  );

  const markAllNotificationsRead = useCallback(async () => {
    setNotifAllRead(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notifAllRead: true }),
      });
      if (res.ok) {
        const data = await res.json();
        applyServerState(data.state);
      }
    } catch {
      // ignore
    }
    pushToast('Notifications marquées comme lues', { tone: 'info' });
  }, [applyServerState, pushToast]);

  const login = useCallback(
    async (
      email?: string,
      options?: { password?: string; remember?: boolean; method?: 'password' | 'magic' }
    ): Promise<ActionResponse> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email?.trim() || '',
            password: options?.password ?? '',
            remember: options?.remember ?? true,
            method: options?.method ?? 'password',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Connexion impossible.' };
        }
        if (data.magicSent) {
          return {
            ok: true,
            emailResult: data.emailResult,
            magicUrl: data.magicUrl,
          };
        }
        if (data.admin) setAdmin(data.admin);
        setIsAuthenticated(true);
        setHasBackofficeAccess(Boolean(data.hasBackofficeAccess));
        setIsSuperAdmin(Boolean(data.isSuperAdmin));
        setPermissions(data.permissions || DEFAULT_PERMISSIONS);
        setMemberProfile(data.memberProfile || null);
        if (data.state) applyServerState(data.state);
        return { ok: true, hasBackofficeAccess: Boolean(data.hasBackofficeAccess) };
      } catch {
        return { ok: false, error: 'Erreur réseau lors de la connexion.' };
      }
    },
    [applyServerState]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      remember?: boolean;
    }): Promise<ActionResponse> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: payload.name.trim(),
            email: payload.email.trim(),
            password: payload.password,
            remember: payload.remember ?? true,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Inscription impossible.' };
        }
        if (data.state) applyServerState(data.state);
        if (data.pendingApproval) {
          return {
            ok: true,
            pendingApproval: true,
            message:
              data.message ||
              'Compte créé ! Un administrateur doit valider votre accès avant votre première connexion.',
          };
        }
        if (data.admin) setAdmin(data.admin);
        setIsAuthenticated(true);
        setHasBackofficeAccess(Boolean(data.hasBackofficeAccess));
        setIsSuperAdmin(Boolean(data.isSuperAdmin));
        setPermissions(data.permissions || DEFAULT_PERMISSIONS);
        setMemberProfile(data.memberProfile || null);
        return {
          ok: true,
          pendingApproval: false,
          hasBackofficeAccess: Boolean(data.hasBackofficeAccess),
        };
      } catch {
        return { ok: false, error: "Erreur réseau lors de l'inscription." };
      }
    },
    [applyServerState]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    setHasBackofficeAccess(false);
    setIsSuperAdmin(false);
    setPermissions(DEFAULT_PERMISSIONS);
    setMemberProfile(null);
    setAdmin(DEFAULT_ADMIN);
    setUsers([]);
    setRoles([]);
    setLogs([]);
    setAlerts([]);
  }, []);

  const requestAdminPasswordReset = useCallback(
    async (email: string): Promise<ActionResponse> => {
      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Impossible d'envoyer le lien." };
        }
        return { ok: true, emailResult: data.emailResult, resetUrl: data.resetUrl };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    []
  );

  const toggleUserLock = useCallback(
    async (userId: string, reason?: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target) return;

      try {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'toggle_lock', reason }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        const nextStatus: UserStatus = data.nextStatus;
        const previousStatus: UserStatus = data.previousStatus;

        pushToast(
          nextStatus === 'Suspendu'
            ? `Compte de ${target.name} suspendu`
            : `Compte de ${target.name} réactivé`,
          {
            tone: nextStatus === 'Suspendu' ? 'danger' : 'success',
            undoLabel: 'Annuler',
            onUndo: () => {
              void fetch(`/api/users/${encodeURIComponent(userId)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'restore_status', status: previousStatus }),
              })
                .then((r) => r.json())
                .then((d) => applyServerState(d.state));
            },
          }
        );
      } catch {
        pushToast('Erreur réseau lors de la mise à jour', { tone: 'danger' });
      }
    },
    [users, applyServerState, pushToast]
  );

  const approveUser = useCallback(
    async (userId: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target || target.status === 'Actif') return;

      try {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'approve' }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        const previousStatus: UserStatus = data.previousStatus;

        pushToast(`Compte de ${target.name} validé et activé`, {
          tone: 'success',
          undoLabel: 'Annuler',
          onUndo: () => {
            void fetch(`/api/users/${encodeURIComponent(userId)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'restore_status', status: previousStatus }),
            })
              .then((r) => r.json())
              .then((d) => applyServerState(d.state));
          },
        });
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [users, applyServerState, pushToast]
  );

  const changeUserRole = useCallback(
    async (userId: string, roleId: RoleId, reason?: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target || target.roleId === roleId) return;

      try {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'change_role', roleId, reason }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(`Rôle de ${target.name} changé en ${data.roleName}`, { tone: 'info' });
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [users, applyServerState, pushToast]
  );

  const changeUserPlan = useCallback(
    async (userId: string, plan: UserPlan) => {
      const target = users.find((u) => u.id === userId);
      if (!target || target.plan === plan) return;

      try {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'change_plan', plan }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(`Plan de ${target.name} passé en ${plan}`, { tone: 'success' });
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [users, applyServerState, pushToast]
  );

  const sendUserEmail = useCallback(
    async (userId: string, subject: string, body: string): Promise<ActionResponse> => {
      const target = users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'Utilisateur introuvable.' };

      try {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'send_email', subject, body }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || "Échec de l'envoi", { tone: 'danger' });
          return { ok: false, error: data.error };
        }
        applyServerState(data.state);
        const emailResult: EmailApiResult | undefined = data.emailResult;
        if (emailResult?.delivered) {
          pushToast(`E-mail envoyé à ${target.email}`, { tone: 'success' });
        } else {
          pushToast(emailResult?.warning || `Message enregistré pour ${target.name}`, {
            tone: 'info',
          });
        }
        return { ok: true, emailResult };
      } catch {
        pushToast("Erreur réseau lors de l'envoi", { tone: 'danger' });
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [users, applyServerState, pushToast]
  );

  const sendPasswordReset = useCallback(
    async (userId: string): Promise<ActionResponse> => {
      const target = users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'Utilisateur introuvable.' };

      try {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'reset_password' }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || "Impossible d'envoyer le lien", { tone: 'danger' });
          return { ok: false, error: data.error };
        }
        applyServerState(data.state);
        const emailResult: EmailApiResult | undefined = data.emailResult;
        if (emailResult?.delivered) {
          pushToast(`Lien de réinitialisation envoyé par e-mail à ${target.email}`, {
            tone: 'success',
          });
        } else {
          pushToast(`Lien généré pour ${target.email}`, {
            tone: 'info',
            undoLabel: 'Copier le lien',
            onUndo: () => {
              if (data.resetUrl) void navigator.clipboard?.writeText(data.resetUrl);
            },
          });
        }
        return { ok: true, emailResult, resetUrl: data.resetUrl };
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [users, applyServerState, pushToast]
  );

  const bulkUpdateStatus = useCallback(
    async (userIds: string[], status: UserStatus) => {
      if (userIds.length === 0) return;
      try {
        const res = await fetch('/api/users/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'status', userIds, status }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(
          `${userIds.length} utilisateur${userIds.length > 1 ? 's' : ''} passé${
            userIds.length > 1 ? 's' : ''
          } en « ${status} »`,
          { tone: status === 'Suspendu' ? 'danger' : 'success' }
        );
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [applyServerState, pushToast]
  );

  const bulkChangeRole = useCallback(
    async (userIds: string[], roleId: RoleId) => {
      if (userIds.length === 0) return;
      try {
        const res = await fetch('/api/users/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'role', userIds, roleId }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(`Rôle « ${data.roleName} » appliqué à ${userIds.length} membres`, {
          tone: 'info',
        });
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [applyServerState, pushToast]
  );

  const inviteUser = useCallback(
    async (payload: {
      name: string;
      email: string;
      roleId: RoleId;
      plan: UserPlan;
    }): Promise<ActionResponse> => {
      try {
        const res = await fetch('/api/users/invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Impossible d'envoyer l'invitation." };
        }
        applyServerState(data.state);
        const emailResult: EmailApiResult | undefined = data.emailResult;
        if (emailResult?.delivered) {
          pushToast(`Invitation envoyée par e-mail à ${payload.email}`, { tone: 'success' });
        } else {
          pushToast(`Invitation créée pour ${payload.name}`, {
            tone: 'info',
            undoLabel: 'Copier le lien',
            onUndo: () => {
              if (data.acceptUrl) void navigator.clipboard?.writeText(data.acceptUrl);
            },
          });
        }
        return { ok: true, emailResult, acceptUrl: data.acceptUrl };
      } catch {
        return { ok: false, error: 'Erreur réseau lors de l’envoi.' };
      }
    },
    [applyServerState, pushToast]
  );

  const toggleRolePermission = useCallback(
    async (roleId: RoleId, permission: PermissionKey) => {
      try {
        const res = await fetch(`/api/roles/${encodeURIComponent(roleId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'toggle_permission', permission }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action réservée au Super administrateur', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [applyServerState, pushToast]
  );

  const createRole = useCallback(
    async (name: string, description: string): Promise<RoleId | null> => {
      try {
        const res = await fetch('/api/roles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, description }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Création impossible', { tone: 'danger' });
          return null;
        }
        applyServerState(data.state);
        pushToast(`Rôle « ${data.role.name} » créé`, { tone: 'success' });
        return data.role.id;
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
        return null;
      }
    },
    [applyServerState, pushToast]
  );

  const renameRole = useCallback(
    async (roleId: RoleId, name: string) => {
      try {
        const res = await fetch(`/api/roles/${encodeURIComponent(roleId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'rename', name }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Renommage impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(`Rôle renommé en « ${name.trim()} »`, { tone: 'info' });
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [applyServerState, pushToast]
  );

  const deleteRole = useCallback(
    async (roleId: RoleId) => {
      try {
        const res = await fetch(`/api/roles/${encodeURIComponent(roleId)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Suppression impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(`Rôle « ${data.deletedName} » supprimé`, { tone: 'danger' });
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [applyServerState, pushToast]
  );

  const resolveAlert = useCallback(
    async (alertId: string, suspendAccount: boolean) => {
      try {
        const res = await fetch(`/api/alerts/${encodeURIComponent(alertId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ suspendAccount }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Action impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(
          suspendAccount ? 'Compte suspendu suite à l’alerte sécurité' : 'Alerte sécurité classée',
          { tone: suspendAccount ? 'danger' : 'info' }
        );
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [applyServerState, pushToast]
  );

  const updateSettings = useCallback(
    async (patch: Partial<PlatformSettings>, logSummary?: string) => {
      try {
        const res = await fetch('/api/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ patch, logSummary }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushToast(data.error || 'Enregistrement impossible', { tone: 'danger' });
          return;
        }
        applyServerState(data.state);
        pushToast(logSummary ? `${logSummary} enregistré` : 'Paramètres enregistrés', {
          tone: 'success',
        });
      } catch {
        pushToast('Erreur réseau', { tone: 'danger' });
      }
    },
    [applyServerState, pushToast]
  );

  const regenerateApiKey = useCallback(async (): Promise<string | null> => {
    try {
      const res = await fetch('/api/settings/api-key', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Impossible de régénérer la clé', { tone: 'danger' });
        return null;
      }
      applyServerState(data.state);
      pushToast(`Nouvelle clé générée (sk_live_••••${data.apiKeySuffix})`, { tone: 'success' });
      return data.fullKey || null;
    } catch {
      pushToast('Erreur réseau', { tone: 'danger' });
      return null;
    }
  }, [applyServerState, pushToast]);

  const resetDemoStats = useCallback(async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Action réservée au Super administrateur', { tone: 'danger' });
        return;
      }
      applyServerState(data.state);
      pushToast('Données de démonstration réinitialisées', { tone: 'info' });
    } catch {
      pushToast('Erreur réseau', { tone: 'danger' });
    }
  }, [applyServerState, pushToast]);

  const exportFullBackup = useCallback(async () => {
    try {
      const res = await fetch('/api/backup', { method: 'POST' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        pushToast(data.error || 'Export réservé au Super administrateur', { tone: 'danger' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pulseadmin-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      await refreshState();
      pushToast('Sauvegarde complète téléchargée (JSON)', { tone: 'success' });
    } catch {
      pushToast('Erreur réseau lors de la sauvegarde', { tone: 'danger' });
    }
  }, [refreshState, pushToast]);

  const exportUsersCsv = useCallback(
    (subset?: PlatformUser[]) => {
      if (!isSuperAdmin && !permissions.export_csv) {
        pushToast('Votre rôle ne dispose pas de la permission Exporter (CSV).', { tone: 'danger' });
        return;
      }
      const list = subset ?? users;
      downloadCsv(
        `pulseadmin-utilisateurs-${new Date().toISOString().slice(0, 10)}.csv`,
        ['ID', 'Nom', 'E-mail', 'Rôle', 'Statut', 'Plan', 'Inscription', 'Dernière activité'],
        list.map((u) => [
          u.id,
          u.name,
          u.email,
          u.roleLabel,
          u.status,
          u.plan,
          u.registeredAt,
          u.lastActive,
        ])
      );
      pushToast(`Export CSV généré (${list.length} utilisateurs)`, { tone: 'success' });
    },
    [users, isSuperAdmin, permissions.export_csv, pushToast]
  );

  const exportLogsCsv = useCallback(
    (subset?: ActivityLog[]) => {
      if (!isSuperAdmin && !permissions.export_csv) {
        pushToast('Votre rôle ne dispose pas de la permission Exporter (CSV).', { tone: 'danger' });
        return;
      }
      const list = subset ?? logs;
      downloadCsv(
        `pulseadmin-journal-${new Date().toISOString().slice(0, 10)}.csv`,
        ['ID', 'Date', 'Auteur', 'Action', 'Cible', 'Catégorie', 'Motif'],
        list.map((l) => [
          l.id,
          l.fullDateTime,
          l.actorName,
          l.verb,
          l.targetName,
          l.category,
          l.reason || '',
        ])
      );
      pushToast(`Export CSV du journal généré (${list.length} actions)`, { tone: 'success' });
    },
    [logs, isSuperAdmin, permissions.export_csv, pushToast]
  );

  const totalUsersDisplayCount = useMemo(
    () => (users.length > 0 ? 1248 + (users.length - 14) : 0),
    [users.length]
  );

  const value = useMemo<PulseAdminContextValue>(
    () => ({
      hydrated,
      isAuthenticated,
      hasBackofficeAccess,
      isSuperAdmin,
      permissions,
      memberProfile,
      emailConfigured,
      googleOAuthConfigured,
      storageBackend,
      admin,
      users,
      roles,
      logs,
      alerts,
      settings,
      notifAllRead,
      markAllNotificationsRead,
      toasts,
      inviteModalOpen,
      setInviteModalOpen,
      commandOpen,
      setCommandOpen,
      login,
      register,
      logout,
      requestAdminPasswordReset,
      pushToast,
      dismissToast,
      toggleUserLock,
      approveUser,
      changeUserPlan,
      sendUserEmail,
      sendPasswordReset,
      bulkUpdateStatus,
      changeUserRole,
      bulkChangeRole,
      inviteUser,
      toggleRolePermission,
      createRole,
      renameRole,
      deleteRole,
      resolveAlert,
      updateSettings,
      regenerateApiKey,
      resetDemoStats,
      exportUsersCsv,
      exportLogsCsv,
      exportFullBackup,
      refreshState,
      totalUsersDisplayCount,
    }),
    [
      hydrated,
      isAuthenticated,
      hasBackofficeAccess,
      isSuperAdmin,
      permissions,
      memberProfile,
      emailConfigured,
      googleOAuthConfigured,
      storageBackend,
      admin,
      users,
      roles,
      logs,
      alerts,
      settings,
      notifAllRead,
      markAllNotificationsRead,
      toasts,
      inviteModalOpen,
      commandOpen,
      login,
      register,
      logout,
      requestAdminPasswordReset,
      pushToast,
      dismissToast,
      toggleUserLock,
      approveUser,
      changeUserPlan,
      sendUserEmail,
      sendPasswordReset,
      bulkUpdateStatus,
      changeUserRole,
      bulkChangeRole,
      inviteUser,
      toggleRolePermission,
      createRole,
      renameRole,
      deleteRole,
      resolveAlert,
      updateSettings,
      regenerateApiKey,
      resetDemoStats,
      exportUsersCsv,
      exportLogsCsv,
      exportFullBackup,
      refreshState,
      totalUsersDisplayCount,
    ]
  );

  return <PulseAdminContext.Provider value={value}>{children}</PulseAdminContext.Provider>;
}

export function usePulseAdmin() {
  const ctx = useContext(PulseAdminContext);
  if (!ctx) throw new Error('usePulseAdmin must be used inside PulseAdminProvider');
  return ctx;
}
