import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest, isOwnerAdminEmail, type SessionPayload } from '@/lib/auth';
import { makeInitials, type PulseAdminStoreState } from '@/lib/db';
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
  user: PlatformUser | null;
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
  if (!session) return null;

  const email = session.email.trim().toLowerCase();
  const ownerOverride = isOwnerAdminEmail(email);
  const matchedUser = state.users.find((u) => u.email.toLowerCase() === email) ?? null;

  // Revoke live access immediately if a non-owner account was suspended or set back to pending
  if (!ownerOverride && matchedUser && matchedUser.status !== 'Actif') {
    return null;
  }

  let roleId = 'user';
  let roleLabel = 'Utilisateur';

  if (ownerOverride) {
    roleId = 'super_admin';
    roleLabel = 'Super admin';
  } else if (matchedUser) {
    roleId = matchedUser.roleId;
    const roleObj = state.roles.find((r) => r.id === matchedUser.roleId);
    roleLabel = roleObj?.name || matchedUser.roleLabel;
  } else {
    const matchedRole = state.roles.find(
      (r) => r.name.toLowerCase() === session.role.trim().toLowerCase()
    );
    if (matchedRole) {
      roleId = matchedRole.id;
      roleLabel = matchedRole.name;
    }
  }

  const isSuperAdmin = ownerOverride || roleId === 'super_admin';
  const permissions = resolvePermissionsForRole(roleId, state.roles, ownerOverride);
  const hasBackofficeAccess = hasAnyBackofficePermission(permissions, isSuperAdmin);

  const name = matchedUser?.name || session.name;
  const initials = matchedUser?.initials || session.initials || makeInitials(name);

  return {
    session: {
      ...session,
      name,
      initials,
      email: matchedUser?.email || session.email,
      role: roleLabel,
    },
    user: matchedUser,
    roleId,
    roleLabel,
    name,
    initials,
    email: matchedUser?.email || session.email,
    permissions,
    isSuperAdmin,
    hasBackofficeAccess,
  };
}

export function requireActor(
  request: NextRequest,
  state: PulseAdminStoreState,
  requirement?: 'backoffice' | 'super_admin' | PermissionKey
): { actor: ActorContext; errorResponse?: never } | { actor?: never; errorResponse: NextResponse } {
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
        { error: "Votre rôle ne dispose pas de la permission requise pour cette action." },
        { status: 403 }
      ),
    };
  }

  return { actor };
}

export function isProtectedSuperAdminTarget(target: PlatformUser): boolean {
  return target.roleId === 'super_admin' || isOwnerAdminEmail(target.email);
}
