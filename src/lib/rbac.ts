import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest, isOwnerAdminEmail, type SessionPayload } from '@/lib/auth';
import { makeInitials, type PulseAdminStoreState } from '@/lib/db';
import { verifySameOrigin } from '@/lib/security';
import type { PermissionKey, PlatformUser, RoleItem } from '@/types/pulseadmin';

export const FULL_PERMISSIONS: Record<PermissionKey, boolean> = {
  view_users: true,
  toggle_user_status: true,
  change_roles: true,
  view_audit_logs: true,
  export_csv: true,
  edit_settings: true,
};

export const EMPTY_PERMISSIONS: Record<PermissionKey, boolean> = {
  view_users: false,
  toggle_user_status: false,
  change_roles: false,
  view_audit_logs: false,
  export_csv: false,
  edit_settings: false,
};

export interface ActorContext {
  session: SessionPayload;
  user: PlatformUser;
  roleId: string;
  roleLabel: string;
  name: string;
  initials: string;
  email: string;
  permissions: Record<PermissionKey, boolean>;
  isSuperAdmin: boolean;
  hasBackofficeAccess: boolean;
}

export function resolvePermissionsForRole(
  roleId: string,
  roles: RoleItem[],
  ownerOverride: boolean
): Record<PermissionKey, boolean> {
  if (ownerOverride || roleId === 'super_admin') {
    return { ...FULL_PERMISSIONS };
  }
  const role = roles.find((r) => r.id === roleId);
  if (!role) return { ...EMPTY_PERMISSIONS };
  return {
    view_users: Boolean(role.permissions.view_users),
    toggle_user_status: Boolean(role.permissions.toggle_user_status),
    change_roles: Boolean(role.permissions.change_roles),
    view_audit_logs: Boolean(role.permissions.view_audit_logs),
    export_csv: Boolean(role.permissions.export_csv),
    edit_settings: Boolean(role.permissions.edit_settings),
  };
}

export function hasAnyBackofficePermission(
  permissions: Record<PermissionKey, boolean>,
  isSuperAdmin: boolean
): boolean {
  if (isSuperAdmin) return true;
  return Boolean(
    permissions.view_users ||
      permissions.toggle_user_status ||
      permissions.change_roles ||
      permissions.view_audit_logs ||
      permissions.export_csv ||
      permissions.edit_settings
  );
}

export function resolveActorFromSession(
  session: SessionPayload | null,
  state: PulseAdminStoreState
): ActorContext | null {
  if (!session || !session.email) return null;

  const email = session.email.trim().toLowerCase();
  const ownerOverride = isOwnerAdminEmail(email);
  const matchedUser = state.users.find((u) => u.email.toLowerCase() === email);

  // Strictly require an existing user in state.users — never trust arbitrary session.role claims
  if (!matchedUser) {
    return null;
  }

  // Revoke live access immediately if a non-owner account is suspended/pending/invited
  if (!ownerOverride && matchedUser.status !== 'Actif') {
    return null;
  }

  // Enforce sessionVersion revocation (password reset, suspension, or role change invalidates old cookies)
  const currentSv = matchedUser.sessionVersion ?? 0;
  if (typeof session.sv === 'number' && session.sv !== currentSv) {
    return null;
  }
  if (currentSv > 0 && typeof session.sv !== 'number') {
    return null;
  }

  const roleId = ownerOverride ? 'super_admin' : matchedUser.roleId;
  const roleObj = state.roles.find((r) => r.id === roleId);
  const roleLabel = ownerOverride ? 'Super admin' : roleObj?.name || matchedUser.roleLabel;

  const isSuperAdmin = ownerOverride || roleId === 'super_admin';
  const permissions = resolvePermissionsForRole(roleId, state.roles, ownerOverride);
  const hasBackofficeAccess = hasAnyBackofficePermission(permissions, isSuperAdmin);

  const name = matchedUser.name;
  const initials = matchedUser.initials || makeInitials(name);

  return {
    session: {
      ...session,
      name,
      initials,
      email: matchedUser.email,
      role: roleLabel,
      sv: currentSv,
    },
    user: matchedUser,
    roleId,
    roleLabel,
    name,
    initials,
    email: matchedUser.email,
    permissions,
    isSuperAdmin,
    hasBackofficeAccess,
  };
}

/**
 * Filters workspace state according to the actor's live RBAC permissions.
 * Applied to both GET /api/state and every mutating API response.
 */
export function scopeStateForActor(
  state: PulseAdminStoreState,
  actor: ActorContext
): PulseAdminStoreState {
  const canViewUsers = actor.isSuperAdmin || actor.permissions.view_users;
  const canViewLogs = actor.isSuperAdmin || actor.permissions.view_audit_logs;
  const canEditSettings = actor.isSuperAdmin || actor.permissions.edit_settings;

  return {
    ...state,
    users: canViewUsers ? state.users : [actor.user],
    logs: canViewLogs ? state.logs : [],
    alerts: canViewLogs ? state.alerts : [],
    settings: canEditSettings
      ? state.settings
      : {
          ...state.settings,
          apiKeySuffix: '••••',
        },
  };
}

export function requireActor(
  request: NextRequest,
  state: PulseAdminStoreState,
  requirement?: 'backoffice' | 'super_admin' | PermissionKey
): { actor: ActorContext; errorResponse?: never } | { actor?: never; errorResponse: NextResponse } {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const csrfError = verifySameOrigin(request);
    if (csrfError) return { errorResponse: csrfError };
  }

  const session = getSessionFromRequest(request);
  const actor = resolveActorFromSession(session, state);

  if (!actor) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Authentification requise. Veuillez vous reconnecter.' },
        { status: 401 }
      ),
    };
  }

  if (!requirement) {
    return { actor };
  }

  if (requirement === 'backoffice') {
    if (!actor.hasBackofficeAccess) {
      return {
        errorResponse: NextResponse.json(
          { error: 'Accès réservé à l’équipe d’administration.' },
          { status: 403 }
        ),
      };
    }
    return { actor };
  }

  if (requirement === 'super_admin') {
    if (!actor.isSuperAdmin) {
      return {
        errorResponse: NextResponse.json(
          { error: 'Action réservée au Super administrateur.' },
          { status: 403 }
        ),
      };
    }
    return { actor };
  }

  if (!actor.isSuperAdmin && !actor.permissions[requirement]) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Votre rôle ne dispose pas de la permission requise pour cette action.' },
        { status: 403 }
      ),
    };
  }

  return { actor };
}

export function isProtectedSuperAdminTarget(target: PlatformUser): boolean {
  return target.roleId === 'super_admin' || isOwnerAdminEmail(target.email);
}
