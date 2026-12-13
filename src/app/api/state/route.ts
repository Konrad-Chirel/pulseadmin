import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest, isGoogleOAuthConfigured } from '@/lib/auth';
import { getStorageBackendLabel, getStoreState } from '@/lib/db';
import { isEmailConfigured } from '@/lib/email';
import { EMPTY_PERMISSIONS, resolveActorFromSession, scopeStateForActor } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = getSessionFromRequest(request);
    const state = await getStoreState();
    const actor = resolveActorFromSession(session, state);

    // Minimal non-sensitive public config (no allowedDomains or internal storageBackend leaked unauthenticated)
    const publicSettings = {
      productName: state.settings.productName,
      accessMode: state.settings.accessMode,
      authMethods: state.settings.authMethods,
      restrictDomains: state.settings.restrictDomains,
      enforceStrongPassword: state.settings.security.enforceStrongPassword,
      maintenanceMode: state.settings.maintenanceMode,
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
        meta: {
          emailConfigured: isEmailConfigured(),
          googleOAuthConfigured: isGoogleOAuthConfigured(),
        },
      });
    }

    const adminProfile = {
      name: actor.name,
      initials: actor.initials,
      email: actor.email,
      role: actor.roleLabel,
      roleId: actor.roleId,
    };

    const meta = {
      emailConfigured: isEmailConfigured(),
      googleOAuthConfigured: isGoogleOAuthConfigured(),
      storageBackend: actor.hasBackofficeAccess ? getStorageBackendLabel() : undefined,
    };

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

    return NextResponse.json({
      authenticated: true,
      admin: adminProfile,
      permissions: actor.permissions,
      hasBackofficeAccess: true,
      isSuperAdmin: actor.isSuperAdmin,
      memberProfile: actor.user,
      state: scopeStateForActor(state, actor),
      publicSettings,
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: 'Service temporairement indisponible.' },
      { status: 503 }
    );
  }
}
