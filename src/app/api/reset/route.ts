import { NextResponse, type NextRequest } from 'next/server';
import { getStoreState, resetStoreState } from '@/lib/db';
import { requireActor } from '@/lib/rbac';

export async function POST(request: NextRequest) {
  try {
    const state = await getStoreState();
    const auth = requireActor(request, state, 'super_admin');
    if (auth.errorResponse) return auth.errorResponse;

    const nextState = await resetStoreState();
    return NextResponse.json({ success: true, state: nextState });
  } catch {
    return NextResponse.json(
      { error: 'Service temporairement indisponible.' },
      { status: 503 }
    );
  }
}
