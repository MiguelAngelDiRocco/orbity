import { NextRequest, NextResponse } from 'next/server';
import { getWatchProviders } from '@/lib/api/tmdb';

export async function GET(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get('id'));
  const type = req.nextUrl.searchParams.get('type');

  if (!id || (type !== 'tv' && type !== 'movie')) {
    return NextResponse.json({ error: 'Missing or invalid params' }, { status: 400 });
  }

  const providers = await getWatchProviders(id, type);

  return NextResponse.json(providers, {
    headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
  });
}
