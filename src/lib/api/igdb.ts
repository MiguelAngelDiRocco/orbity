/**
 * IGDB API client — server-only.
 * Authenticates via Twitch client_credentials and caches the token in memory.
 * https://api-docs.igdb.com/
 */

// ─── Token cache ─────────────────────────────────────────────────────────────

interface TokenCache {
  token: string;
  expiresAt: number;
}

let _tokenCache: TokenCache | null = null;

/** Reset token cache — for testing only. */
export function _resetTokenCacheForTesting(): void {
  _tokenCache = null;
}

async function getTwitchToken(): Promise<string> {
  const now = Date.now();
  if (_tokenCache && _tokenCache.expiresAt > now + 60_000) {
    return _tokenCache.token;
  }

  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('TWITCH_CLIENT_ID or TWITCH_CLIENT_SECRET is not set');
  }

  const url = new URL('https://id.twitch.tv/oauth2/token');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('client_secret', clientSecret);
  url.searchParams.set('grant_type', 'client_credentials');

  const res = await fetch(url.toString(), { method: 'POST', cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Twitch token error: ${res.status}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  _tokenCache = { token: data.access_token, expiresAt: now + data.expires_in * 1000 };
  return _tokenCache.token;
}

// ─── Fetch helper ─────────────────────────────────────────────────────────────

async function igdbFetch<T>(endpoint: string, body: string): Promise<T> {
  const clientId = process.env.TWITCH_CLIENT_ID!;
  const token = await getTwitchToken();

  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain',
    },
    body,
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`IGDB ${res.status}: ${endpoint}`);
  }

  return res.json() as Promise<T>;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type IGDBGame = {
  id: number;
  name: string;
  cover?: { id: number; url: string };
  first_release_date?: number; // Unix timestamp (seconds)
  summary?: string;
  storyline?: string;
  rating?: number;
  aggregated_rating?: number;
  aggregated_rating_count?: number;
  genres?: Array<{ id: number; name: string }>;
  platforms?: Array<{ id: number; name: string }>;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function igdbCoverUrl(url: string | undefined): string | null {
  if (!url) return null;
  return url.replace('//images', 'https://images').replace('t_thumb', 't_cover_big');
}

function igdbYear(timestamp: number | undefined): string | null {
  if (!timestamp) return null;
  return new Date(timestamp * 1000).getFullYear().toString();
}

const GAME_FIELDS =
  'id,name,cover.url,first_release_date,summary,rating,aggregated_rating,aggregated_rating_count,genres.name,platforms.id,platforms.name';

// ─── Search ──────────────────────────────────────────────────────────────────

export async function searchGames(q: string): Promise<IGDBGame[]> {
  if (q.trim().length < 2) return [];
  const body = `search "${q.replace(/"/g, '')}"; fields ${GAME_FIELDS}; limit 10; where version_parent = null;`;
  return igdbFetch<IGDBGame[]>('games', body);
}

// ─── Detail ──────────────────────────────────────────────────────────────────

export async function getGame(id: number): Promise<IGDBGame | null> {
  const body = `fields ${GAME_FIELDS},storyline; where id = ${id};`;
  const results = await igdbFetch<IGDBGame[]>('games', body);
  return results[0] ?? null;
}

// ─── Discovery / Browse ──────────────────────────────────────────────────────

/** Popular games sorted by number of ratings (most reviewed = most popular). */
export async function getPopularGames(): Promise<IGDBGame[]> {
  const body = `fields ${GAME_FIELDS}; where aggregated_rating_count > 10 & version_parent = null & cover != null; sort aggregated_rating_count desc; limit 20;`;
  return igdbFetch<IGDBGame[]>('games', body);
}

/** Games released in the past 30 days, timestamp rounded to the hour for stable cache. */
export async function getNewReleases(): Promise<IGDBGame[]> {
  const nowSec = Math.floor(Date.now() / 3_600_000) * 3600; // rounded to hour
  const monthAgo = nowSec - 30 * 24 * 3600;
  const body = `fields ${GAME_FIELDS}; where first_release_date >= ${monthAgo} & first_release_date <= ${nowSec} & version_parent = null & cover != null; sort first_release_date desc; limit 20;`;
  return igdbFetch<IGDBGame[]>('games', body);
}

/** Upcoming games (future release dates), closest first. */
export async function getUpcomingGames(): Promise<IGDBGame[]> {
  const nowSec = Math.floor(Date.now() / 3_600_000) * 3600;
  const body = `fields ${GAME_FIELDS}; where first_release_date > ${nowSec} & version_parent = null & cover != null; sort first_release_date asc; limit 20;`;
  return igdbFetch<IGDBGame[]>('games', body);
}

/** Top-rated games with at least 20 ratings. */
export async function getTopRatedGames(): Promise<IGDBGame[]> {
  const body = `fields ${GAME_FIELDS}; where aggregated_rating >= 80 & aggregated_rating_count >= 20 & version_parent = null & cover != null; sort aggregated_rating desc; limit 20;`;
  return igdbFetch<IGDBGame[]>('games', body);
}

/** Games filtered by IGDB genre id. */
export async function getGamesByGenre(genreId: number): Promise<IGDBGame[]> {
  const body = `fields ${GAME_FIELDS}; where genres = (${genreId}) & version_parent = null & cover != null & aggregated_rating_count > 5; sort aggregated_rating_count desc; limit 20;`;
  return igdbFetch<IGDBGame[]>('games', body);
}

/** IGDB genre list — used to power the genre filter bar. */
export async function getIGDBGenres(): Promise<Array<{ id: number; name: string }>> {
  const body = `fields id,name; sort name asc; limit 20;`;
  return igdbFetch<Array<{ id: number; name: string }>>('genres', body);
}

// ─── Normalised export ────────────────────────────────────────────────────────

export function normaliseGame(g: IGDBGame) {
  return {
    externalId: g.id,
    title: g.name,
    year: igdbYear(g.first_release_date),
    posterUrl: igdbCoverUrl(g.cover?.url),
    mediaType: 'game' as const,
    overview: g.summary ?? null,
    metadata: {
      rating: g.rating ? Math.round(g.rating) / 10 : undefined,
      genres: g.genres?.map((genre) => genre.name),
    },
  };
}
