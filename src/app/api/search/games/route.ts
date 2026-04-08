import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { checkRateLimit } from '../_lib/ratelimit';
import { searchGames, normaliseGame } from '@/lib/api/igdb';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { allowed } = checkRateLimit(session.user.id);
  if (!allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const q = req.nextUrl.searchParams.get('q') ?? '';
  const games = await searchGames(q);
  return NextResponse.json(games.map(normaliseGame));
}
