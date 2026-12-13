import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest, isGoogleOAuthConfigured } from '@/lib/auth';
import { getStorageBackendLabel, getStoreState } from '@/lib/db';
import { isEmailConfigured } from '@/lib/email';
import { EMPTY_PERMISSIONS, resolveActorFromSession } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = getSessionFromRequest(request);
  const state = await getStoreState();
  const actor = resolveActorFromSession(session, state);

  const publicSettings = {
    productName: state.settings.productName,
    supportEmail: state.settings.supportEmail,
    accessMode: state.settings.accessMode,
    authMethods: state.settings.authMethods,
    restrictDomains: state.settings.restrictDomains,
    allowedDomains: state.settings.allowedDomains,
    enforceStrongPassword: state.settings.security.enforceStrongPassword,
    maintenanceMode: state.settings.maintenanceMode,
  };

  const meta = {
    emailConfigured: isEmailConfigured(),
    googleOAuthConfigured: isGoogleOAuthConfigured(),
    storageBackend: getStorageBackendLabel(),
  };

  if (!actor) {
    return NextResponse.json({
      authenticated: false,
      admin: null,
      permissions: EMPTY_PERMISSIONS,
      hasBackofficeAccess: false,
      isSuperAdmin: false,
      memberProfile: null,
      publicSettings,
      meta,
    });
  }

  const adminProfile = {
    name: actor.name,
    initials: actor.initials,
    email: actor.email,
    role: actor.roleLabel,
    roleId: actor.roleId,
  };

  // Standard members only receive their own profile — zero exposure of other users or admin logs
  if (!actor.hasBackofficeAccess) {
    return NextResponse.json({
      authenticated: true,
      admin: adminProfile,
      permissions: actor.permissions,
      hasBackofficeAccess: false,
      isSuperAdmin: false,
      memberProfile: actor.user,
      publicSettings,
      meta,
    });
  }

  // Back-office users receive workspace state scoped by their permissions
  const scopedState = {
    ...state,
    logs: actor.isSuperAdmin || actor.permissions.view_audit_logs ? state.logs : [],
    alerts: actor.isSuperAdmin || actor.permissions.view_audit_logs ? state.alerts : [],
  };

  return NextResponse.json({
    authenticated: true,
    admin: adminProfile,
    permissions: actor.permissions,
    hasBackofficeAccess: true,
    isSuperAdmin: actor.isSuperAdmin,
    memberProfile: actor.user,
    state: scopedState,
    publicSettings,
    meta,
  });
}
