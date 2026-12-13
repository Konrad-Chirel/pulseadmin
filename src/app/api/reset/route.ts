import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { resetStoreState } from '@/lib/db';

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Authentification administrateur requise.' }, { status: 401 });
  }

  const nextState = await resetStoreState();
  return NextResponse.json({ success: true, state: nextState });
}
