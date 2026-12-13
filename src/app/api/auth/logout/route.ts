import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookie } from '@/lib/auth';
import { verifySameOrigin } from '@/lib/security';

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const res = NextResponse.json({ success: true });
  clearSessionCookie(res);
  return res;
}
