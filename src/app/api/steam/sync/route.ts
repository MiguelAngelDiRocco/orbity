import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { syncSteamLibrary } from '@/lib/actions/steam';

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const result = await syncSteamLibrary(session.user.id);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ synced: result.synced });
}
