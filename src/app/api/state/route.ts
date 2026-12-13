import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest, isGoogleOAuthConfigured, isOwnerAdminEmail } from '@/lib/auth';
import { getStorageBackendLabel, getStoreState, makeInitials } from '@/lib/db';
import { isEmailConfigured } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = getSessionFromRequest(request);
  const state = await getStoreState();

  let admin = session
    ? {
        name: session.name,
        initials: session.initials,
        email: session.email,
        role: isOwnerAdminEmail(session.email) ? 'Super admin' : session.role,
      }
    : null;

  if (admin) {
    const matched = state.users.find(
      (u) => u.email.toLowerCase() === admin!.email.toLowerCase()
    );
    if (matched) {
      admin = {
        name: matched.name,
        initials: matched.initials || makeInitials(matched.name),
        email: matched.email,
        role: isOwnerAdminEmail(matched.email) ? 'Super admin' : matched.roleLabel,
      };
    }
  }

  return NextResponse.json({
    authenticated: Boolean(session),
    admin,
    state,
    meta: {
      emailConfigured: isEmailConfigured(),
      googleOAuthConfigured: isGoogleOAuthConfigured(),
      storageBackend: getStorageBackendLabel(),
    },
  });
}
