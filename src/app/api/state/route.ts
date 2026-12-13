import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest, isGoogleOAuthConfigured } from '@/lib/auth';
import { getStorageBackendLabel, getStoreState } from '@/lib/db';
import { isEmailConfigured } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = getSessionFromRequest(request);
  const state = await getStoreState();

  return NextResponse.json({
    authenticated: Boolean(session),
    admin: session
      ? {
          name: session.name,
          initials: session.initials,
          email: session.email,
          role: session.role,
        }
      : null,
    state,
    meta: {
      emailConfigured: isEmailConfigured(),
      googleOAuthConfigured: isGoogleOAuthConfigured(),
      storageBackend: getStorageBackendLabel(),
    },
  });
}
