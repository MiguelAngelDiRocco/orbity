import { Film, Tv } from 'lucide-react';
import { auth } from '@/auth';
import {
  getTrendingTV,
  getTrendingMovies,
  getTopRatedTV,
  getTopRatedMovies,
  getAiringTodayTV,
  getUpcomingMovies,
  getTVGenres,
  getMovieGenres,
  posterUrl,
  type TMDBTVShow,
  type TMDBMovie,
} from '@/lib/api/tmdb';
import { MediaCatalogClient, type MediaItem } from '@/components/discover/media-catalog-client';

// ─── Normalizers ─────────────────────────────────────────────────────────────

function normTV(show: TMDBTVShow): MediaItem {
  return {
    id: show.id,
    title: show.name,
    year: show.first_air_date?.split('-')[0] ?? null,
    posterUrl: posterUrl(show.poster_path),
    rating: show.vote_average ?? null,
    mediaType: 'tv',
    releaseDate: show.first_air_date ?? null,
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

function interleave<T>(a: T[], b: T[]): T[] {
  const result: T[] = [];
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (i < a.length) result.push(a[i]!);
    if (i < b.length) result.push(b[i]!);
  }
  return result;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DiscoverSeriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const registerHref = `/${locale}/register`;

  const [
    trendingTVRaw,
    trendingMoviesRaw,
    topRatedTVRaw,
    topRatedMoviesRaw,
    airingTodayRaw,
    upcomingMoviesRaw,
    tvGenres,
    movieGenres,
  ] = (await Promise.allSettled([
    getTrendingTV('week'),
    getTrendingMovies('week'),
    getTopRatedTV(),
    getTopRatedMovies(),
    getAiringTodayTV(),
    getUpcomingMovies(),
    getTVGenres(),
    getMovieGenres(),
  ]).then((results) => results.map((r) => (r.status === 'fulfilled' ? r.value : [])))) as [
    TMDBTVShow[],
    TMDBMovie[],
    TMDBTVShow[],
    TMDBMovie[],
    TMDBTVShow[],
    TMDBMovie[],
    Array<{ id: number; name: string }>,
    Array<{ id: number; name: string }>,
  ];

  // Hidden gems: rating > 8.0 and not already in trending
  const trendingTVIds = new Set(trendingTVRaw.map((s) => s.id));
  const trendingMovieIds = new Set(trendingMoviesRaw.map((m) => m.id));
  const hiddenGemsTVRaw = topRatedTVRaw.filter(
    (s) => s.vote_average > 8.0 && !trendingTVIds.has(s.id),
  );
  const hiddenGemsMoviesRaw = topRatedMoviesRaw.filter(
    (m) => m.vote_average > 8.0 && !trendingMovieIds.has(m.id),
  );

  const trendingTV = trendingTVRaw.map(normTV);
  const trendingMovies = trendingMoviesRaw.map(normMovie);
  const trendingAll = interleave(trendingTV, trendingMovies).slice(0, 12);

  return (
    <div className="space-y-10 px-6 py-8 pb-20 lg:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center">
          <Tv className="h-7 w-7 text-primary" />
          <Film className="ml-1 h-6 w-6 text-primary/70" />
        </div>
        <h1 className="font-display text-3xl font-[700] tracking-tight">Series &amp; Películas</h1>
      </div>

      <MediaCatalogClient
        trendingAll={trendingAll}
        trendingTV={trendingTV}
        trendingMovies={trendingMovies}
        topRatedTV={topRatedTVRaw.map(normTV)}
        topRatedMovies={topRatedMoviesRaw.map(normMovie)}
        airingToday={airingTodayRaw.map(normTV)}
        upcomingMovies={upcomingMoviesRaw.map(normMovie)}
        hiddenGemsTV={hiddenGemsTVRaw.slice(0, 8).map(normTV)}
        hiddenGemsMovies={hiddenGemsMoviesRaw.slice(0, 8).map(normMovie)}
        tvGenres={tvGenres}
        movieGenres={movieGenres}
        registerHref={registerHref}
        userId={userId}
      />
    </div>
  );
}
