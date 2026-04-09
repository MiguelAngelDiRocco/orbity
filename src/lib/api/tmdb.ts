/**
 * TMDB API client — server-only.
 * Uses Bearer token (TMDB_ACCESS_TOKEN) for all requests.
 * https://developers.themoviedb.org/3
 */

const BASE = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p/w500';

function getToken(): string {
  const token = process.env.TMDB_ACCESS_TOKEN;
  if (!token) throw new Error('TMDB_ACCESS_TOKEN is not set');
  return token;
}

async function tmdbFetch<T>(
  path: string,
  params: Record<string, string> = {},
  revalidate = 3600,
): Promise<T> {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set('language', 'es-ES');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${getToken()}` },
    next: { revalidate },
  });

  if (!res.ok) {
    throw new Error(`TMDB ${res.status}: ${path}`);
  }

  return res.json() as Promise<T>;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type TMDBMovie = {
  id: number;
  title: string;
  release_date: string;
  poster_path: string | null;
  overview: string;
  vote_average: number;
  genre_ids?: number[];
  genres?: Array<{ id: number; name: string }>;
  runtime?: number;
};

export type TMDBTVShow = {
  id: number;
  name: string;
  first_air_date: string;
  poster_path: string | null;
  overview: string;
  vote_average: number;
  number_of_seasons?: number;
  number_of_episodes?: number;
  genres?: Array<{ id: number; name: string }>;
};

export type TMDBSeason = {
  id: number;
  season_number: number;
  episode_count: number;
  name: string;
  overview: string;
  poster_path: string | null;
  episodes?: TMDBEpisode[];
};

export type TMDBEpisode = {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  air_date: string;
  vote_average: number;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function posterUrl(path: string | null | undefined): string | null {
  return path ? `${IMG_BASE}${path}` : null;
}

function releaseYear(date: string | null | undefined): string | null {
  if (!date) return null;
  return date.split('-')[0] ?? null;
}

// ─── Search ──────────────────────────────────────────────────────────────────

export async function searchMovies(q: string): Promise<TMDBMovie[]> {
  if (q.trim().length < 2) return [];
  const data = await tmdbFetch<{ results: TMDBMovie[] }>('/search/movie', { query: q }, 300);
  return data.results.slice(0, 10);
}

export async function searchTV(q: string): Promise<TMDBTVShow[]> {
  if (q.trim().length < 2) return [];
  const data = await tmdbFetch<{ results: TMDBTVShow[] }>('/search/tv', { query: q }, 300);
  return data.results.slice(0, 10);
}

// ─── Detail ──────────────────────────────────────────────────────────────────

export async function getMovie(id: number): Promise<TMDBMovie> {
  return tmdbFetch<TMDBMovie>(`/movie/${id}`, {}, 86400);
}

export async function getTV(id: number): Promise<TMDBTVShow> {
  return tmdbFetch<TMDBTVShow>(`/tv/${id}`, {}, 86400);
}

export async function getTVSeason(tvId: number, season: number): Promise<TMDBSeason> {
  return tmdbFetch<TMDBSeason>(`/tv/${tvId}/season/${season}`, {}, 86400);
}

export async function getTVEpisodes(tvId: number, season: number): Promise<TMDBEpisode[]> {
  const data = await getTVSeason(tvId, season);
  return data.episodes ?? [];
}

// ─── Discovery / Browse ──────────────────────────────────────────────────────

export type TMDBTrendingItem = TMDBMovie &
  TMDBTVShow & {
    media_type: 'movie' | 'tv' | 'person';
  };

export async function getTrendingMovies(timeWindow: 'day' | 'week' = 'week'): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>(`/trending/movie/${timeWindow}`, {}, 3600);
  return data.results.slice(0, 20);
}

export async function getTrendingTV(timeWindow: 'day' | 'week' = 'week'): Promise<TMDBTVShow[]> {
  const data = await tmdbFetch<{ results: TMDBTVShow[] }>(`/trending/tv/${timeWindow}`, {}, 3600);
  return data.results.slice(0, 20);
}

export async function getUpcomingMovies(): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>('/movie/upcoming', {}, 3600);
  return data.results.slice(0, 20);
}

export async function getTopRatedMovies(): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>('/movie/top_rated', {}, 3600);
  return data.results.slice(0, 20);
}

export async function getTopRatedTV(): Promise<TMDBTVShow[]> {
  const data = await tmdbFetch<{ results: TMDBTVShow[] }>('/tv/top_rated', {}, 3600);
  return data.results.slice(0, 20);
}

export async function getAiringTodayTV(): Promise<TMDBTVShow[]> {
  const data = await tmdbFetch<{ results: TMDBTVShow[] }>('/tv/airing_today', {}, 3600);
  return data.results.slice(0, 20);
}

export type TMDBGenre = { id: number; name: string };

export async function getMovieGenres(): Promise<TMDBGenre[]> {
  const data = await tmdbFetch<{ genres: TMDBGenre[] }>('/genre/movie/list', {}, 86400);
  return data.genres;
}

export async function getTVGenres(): Promise<TMDBGenre[]> {
  const data = await tmdbFetch<{ genres: TMDBGenre[] }>('/genre/tv/list', {}, 86400);
  return data.genres;
}

export async function getByGenreTV(genreId: number): Promise<TMDBTVShow[]> {
  const data = await tmdbFetch<{ results: TMDBTVShow[] }>(
    '/discover/tv',
    { with_genres: String(genreId), sort_by: 'popularity.desc' },
    3600,
  );
  return data.results.slice(0, 20);
}

export async function getByGenreMovie(genreId: number): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>(
    '/discover/movie',
    { with_genres: String(genreId), sort_by: 'popularity.desc' },
    3600,
  );
  return data.results.slice(0, 20);
}

// ─── Watch providers ─────────────────────────────────────────────────────────

type WatchProviderRaw = {
  provider_id: number;
  provider_name: string;
  logo_path: string;
};

type WatchProvidersResponse = {
  results?: {
    AR?: { flatrate?: WatchProviderRaw[] };
    US?: { flatrate?: WatchProviderRaw[] };
  };
};

export type WatchProvider = {
  id: number;
  name: string;
  logoUrl: string;
};

export async function getWatchProviders(
  id: number,
  mediaType: 'tv' | 'movie',
): Promise<WatchProvider[]> {
  const path = mediaType === 'tv' ? `/tv/${id}/watch/providers` : `/movie/${id}/watch/providers`;
  try {
    const data = await tmdbFetch<WatchProvidersResponse>(path, {}, 86400);
    const region = data.results?.AR ?? data.results?.US;
    if (!region) return [];
    return (region.flatrate ?? []).map((p) => ({
      id: p.provider_id,
      name: p.provider_name,
      logoUrl: `https://image.tmdb.org/t/p/original${p.logo_path}`,
    }));
  } catch {
    return [];
  }
}

// ─── Normalised exports ───────────────────────────────────────────────────────

export function normaliseMovie(m: TMDBMovie) {
  return {
    externalId: m.id,
    title: m.title,
    year: releaseYear(m.release_date),
    posterUrl: posterUrl(m.poster_path),
    mediaType: 'movie' as const,
    overview: m.overview || null,
    metadata: {
      rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : undefined,
      genres: m.genres?.map((g) => g.name) ?? m.genre_ids?.map(String),
    },
  };
}

export function normaliseTV(s: TMDBTVShow) {
  return {
    externalId: s.id,
    title: s.name,
    year: releaseYear(s.first_air_date),
    posterUrl: posterUrl(s.poster_path),
    mediaType: 'tv' as const,
    overview: s.overview || null,
    metadata: {
      rating: s.vote_average ? Math.round(s.vote_average * 10) / 10 : undefined,
      genres: s.genres?.map((g) => g.name),
      seasons: s.number_of_seasons,
      episodes: s.number_of_episodes,
    },
  };
}
