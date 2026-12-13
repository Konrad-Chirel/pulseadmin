import { NextResponse } from 'next/server';
import { getStoreState } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await getStoreState();
    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
