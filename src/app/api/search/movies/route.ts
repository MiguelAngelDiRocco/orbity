import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { checkRateLimit } from '../_lib/ratelimit';
import { searchMovies, normaliseMovie } from '@/lib/api/tmdb';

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
  const movies = await searchMovies(q);
  return NextResponse.json(movies.map(normaliseMovie));
}
