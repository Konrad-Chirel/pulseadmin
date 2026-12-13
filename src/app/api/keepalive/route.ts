import { NextResponse } from 'next/server';
import { getStorageBackendLabel, getStoreState } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const state = await getStoreState();
  return NextResponse.json({
    ok: true,
    storage: getStorageBackendLabel(),
    usersCount: state.users.length,
    timestamp: new Date().toISOString(),
  });
}
