import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import {
  getOriginFromRequest,
  isGoogleOAuthConfigured,
  OAUTH_STATE_COOKIE_NAME,
  signToken,
} from '@/lib/auth';
import { getStoreState } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const origin = getOriginFromRequest(request);
  const remember = request.nextUrl.searchParams.get('remember') !== '0';

  const state = await getStoreState();
  if (!state.settings.authMethods.googleOAuth) {
    return NextResponse.redirect(new URL('/connexion?error=google_disabled', origin));
  }

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL('/connexion?error=google_not_configured', origin));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = `${origin}/api/auth/google/callback`;
  const nonce = crypto.randomBytes(16).toString('hex');
  const signedState = signToken(
    { kind: 'oauth_state', nonce, remember },
    10 * 60
  );

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', signedState);
  authUrl.searchParams.set('prompt', 'select_account');

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, signedState, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 10 * 60,
  });
  return res;
}
