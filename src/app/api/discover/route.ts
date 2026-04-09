import { NextRequest, NextResponse } from 'next/server';
import {
  getByGenreTV,
  getByGenreMovie,
  posterUrl,
  type TMDBTVShow,
  type TMDBMovie,
} from '@/lib/api/tmdb';
import { getGamesByGenre, igdbCoverUrl, type IGDBGame } from '@/lib/api/igdb';

// ─── Normalizers (shapes must match MediaItem / GameCatalogItem on the client) ─

type MediaItem = {
  id: number;
  title: string;
  year: string | null;
  posterUrl: string | null;
  rating: number | null;
  mediaType: 'tv' | 'movie';
  releaseDate: string | null;
};

type GameItem = {
  id: number;
  name: string;
  coverUrl: string | null;
  rating: number | null;
  platformIds: number[];
  releaseTimestamp: number | null;
};

function normTV(s: TMDBTVShow): MediaItem {
  return {
    id: s.id,
    title: s.name,
    year: s.first_air_date?.split('-')[0] ?? null,
    posterUrl: posterUrl(s.poster_path),
    rating: s.vote_average ?? null,
    mediaType: 'tv',
    releaseDate: s.first_air_date ?? null,
  };
}

function normMovie(m: TMDBMovie): MediaItem {
  return {
    id: m.id,
    title: m.title,
    year: m.release_date?.split('-')[0] ?? null,
    posterUrl: posterUrl(m.poster_path),
    rating: m.vote_average ?? null,
    mediaType: 'movie',
    releaseDate: m.release_date ?? null,
  };
}

function normGame(g: IGDBGame): GameItem {
  return {
    id: g.id,
    name: g.name,
    coverUrl: igdbCoverUrl(g.cover?.url),
    rating: g.aggregated_rating ?? g.rating ?? null,
    platformIds: g.platforms?.map((p) => p.id) ?? [],
    releaseTimestamp: g.first_release_date ?? null,
  };
}

// ─── Route ────────────────────────────────────────────────────────────────────

const CACHE = 'public, max-age=3600, s-maxage=3600';

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get('type');
  const genre = Number(req.nextUrl.searchParams.get('genre'));

  if (!genre || !['tv', 'movie', 'game'].includes(type ?? '')) {
    return NextResponse.json({ error: 'Missing or invalid params' }, { status: 400 });
  }

  try {
    if (type === 'tv') {
      const items = await getByGenreTV(genre);
      return NextResponse.json(items.map(normTV), { headers: { 'Cache-Control': CACHE } });
    }
    if (type === 'movie') {
      const items = await getByGenreMovie(genre);
      return NextResponse.json(items.map(normMovie), { headers: { 'Cache-Control': CACHE } });
    }
    // type === 'game'
    const items = await getGamesByGenre(genre);
    return NextResponse.json(items.map(normGame), { headers: { 'Cache-Control': CACHE } });
  } catch {
    return NextResponse.json({ error: 'Upstream API error' }, { status: 502 });
  }
}
