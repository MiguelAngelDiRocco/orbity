/**
 * Steam Web API client — server-only. Never import from client components.
 * All functions return null / empty arrays on missing API key or private profiles.
 */

const BASE_URL = 'https://api.steampowered.com';

// ─── Error types ─────────────────────────────────────────────────────────────

export class SteamPrivateProfileError extends Error {
  constructor() {
    super('Steam profile is private');
    this.name = 'SteamPrivateProfileError';
  }
}

export class SteamApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'SteamApiError';
  }
}

// ─── Types ───────────────────────────────────────────────────────────────────

export type SteamPlayerSummary = {
  steamid: string;
  personaname: string;
  profileurl: string;
  avatarfull: string;
  communityvisibilitystate: number; // 1=private, 3=public
};

export type SteamOwnedGame = {
  appid: number;
  name: string;
  playtime_forever: number; // minutes
  playtime_2weeks?: number; // minutes
  rtime_last_played?: number; // unix timestamp
  img_icon_url?: string;
  img_logo_url?: string;
};

export type SteamRecentlyPlayedGame = {
  appid: number;
  name: string;
  playtime_2weeks: number; // minutes
  playtime_forever: number; // minutes
  img_icon_url?: string;
  img_logo_url?: string;
};

// ─── Internal fetch with retry ───────────────────────────────────────────────

async function steamFetch(url: string, maxRetries = 3): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const res = await fetch(url, { next: { revalidate: 0 } });

      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }

      return res;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries - 1) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
  }

  throw lastError ?? new Error('Steam API request failed after retries');
}

function getApiKey(): string | null {
  const key = process.env.STEAM_API_KEY;
  if (!key) {
    console.warn('[steam] STEAM_API_KEY is not set — Steam features disabled');
    return null;
  }
  return key;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Resolve a vanity URL (custom Steam profile name) to a steamId.
 * Returns null if API key missing or vanity URL not found.
 */
export async function resolveVanityUrl(vanityUrl: string): Promise<string | null> {
  const key = getApiKey();
  if (!key) return null;

  try {
    const url = `${BASE_URL}/ISteamUser/ResolveVanityURL/v1/?key=${key}&vanityurl=${encodeURIComponent(vanityUrl)}`;
    const res = await steamFetch(url);

    if (!res.ok) throw new SteamApiError(res.status, `ResolveVanityURL failed: ${res.status}`);

    const data = (await res.json()) as { response: { success: number; steamid?: string } };

    if (data.response.success !== 1) return null;
    return data.response.steamid ?? null;
  } catch (err) {
    console.error('[steam] resolveVanityUrl error:', err);
    return null;
  }
}

/**
 * Get player summary for a given steamId.
 * Returns null if API key missing, profile not found or private (visibility check is caller's job).
 */
export async function getPlayerSummary(steamId: string): Promise<SteamPlayerSummary | null> {
  const key = getApiKey();
  if (!key) return null;

  try {
    const url = `${BASE_URL}/ISteamUser/GetPlayerSummaries/v2/?key=${key}&steamids=${steamId}`;
    const res = await steamFetch(url);

    if (!res.ok) throw new SteamApiError(res.status, `GetPlayerSummaries failed: ${res.status}`);

    const data = (await res.json()) as {
      response: { players: SteamPlayerSummary[] };
    };

    return data.response.players[0] ?? null;
  } catch (err) {
    console.error('[steam] getPlayerSummary error:', err);
    return null;
  }
}

/**
 * Get all owned games for a steamId.
 * Throws SteamPrivateProfileError if the profile is private (communityvisibilitystate !== 3).
 * Returns empty array if API key is missing.
 */
export async function getOwnedGames(steamId: string): Promise<SteamOwnedGame[]> {
  const key = getApiKey();
  if (!key) return [];

  try {
    const url =
      `${BASE_URL}/IPlayerService/GetOwnedGames/v1/?key=${key}` +
      `&steamid=${steamId}&include_appinfo=true&include_played_free_games=true`;

    const res = await steamFetch(url);

    if (res.status === 403) throw new SteamPrivateProfileError();
    if (!res.ok) throw new SteamApiError(res.status, `GetOwnedGames failed: ${res.status}`);

    const data = (await res.json()) as {
      response: { games?: SteamOwnedGame[]; game_count?: number };
    };

    // Steam returns empty response object when profile is private
    if (!data.response.games) throw new SteamPrivateProfileError();

    return data.response.games;
  } catch (err) {
    if (err instanceof SteamPrivateProfileError) throw err;
    console.error('[steam] getOwnedGames error:', err);
    return [];
  }
}

/**
 * Get recently played games (last 2 weeks) for a steamId.
 * Returns empty array if API key missing or on error.
 */
export async function getRecentlyPlayedGames(
  steamId: string,
  count = 10,
): Promise<SteamRecentlyPlayedGame[]> {
  const key = getApiKey();
  if (!key) return [];

  try {
    const url =
      `${BASE_URL}/IPlayerService/GetRecentlyPlayedGames/v1/?key=${key}` +
      `&steamid=${steamId}&count=${count}`;

    const res = await steamFetch(url);

    if (!res.ok)
      throw new SteamApiError(res.status, `GetRecentlyPlayedGames failed: ${res.status}`);

    const data = (await res.json()) as {
      response: { games?: SteamRecentlyPlayedGame[]; total_count?: number };
    };

    return data.response.games ?? [];
  } catch (err) {
    console.error('[steam] getRecentlyPlayedGames error:', err);
    return [];
  }
}

/**
 * Build the CDN URL for a game's header image.
 */
export function steamHeaderImageUrl(appId: number | string): string {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`;
}

/**
 * Build the CDN URL for a game's icon.
 */
export function steamIconUrl(appId: number | string, iconHash: string): string {
  return `https://media.steampowered.com/steamcommunity/public/images/apps/${appId}/${iconHash}.jpg`;
}
