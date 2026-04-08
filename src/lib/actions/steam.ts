'use server';

import { db } from '@/lib/db';
import {
  resolveVanityUrl,
  getPlayerSummary,
  getOwnedGames,
  getRecentlyPlayedGames,
  SteamPrivateProfileError,
  steamHeaderImageUrl,
  steamIconUrl,
  type SteamOwnedGame,
  type SteamRecentlyPlayedGame,
} from '@/lib/steam/steam';

// ─── Types ───────────────────────────────────────────────────────────────────

export type SteamConnectResult =
  | { success: true; steamId: string; personaName: string; gamesCount: number }
  | { success: false; error: string };

export type SteamSyncResult = { success: true; synced: number } | { success: false; error: string };

export type SteamLibraryEntry = {
  id: string;
  appId: string;
  playtimeForever: number;
  playtime2Weeks: number | null;
  lastPlayed: Date | null;
  syncedAt: Date;
  steamGame: {
    id: string;
    steamAppId: string;
    name: string;
    headerImageUrl: string | null;
    iconUrl: string | null;
  };
};

export type SteamStats = {
  totalGames: number;
  totalHours: number;
  hours2Weeks: number;
  mostPlayedGame: { name: string; hours: number } | null;
  mostRecentGame: { name: string; appId: string; headerImageUrl: string | null } | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Determine if input is a raw 64-bit Steam ID or a vanity URL. */
function isSteamId64(input: string): boolean {
  return /^\d{17}$/.test(input.trim());
}

// ─── Actions ─────────────────────────────────────────────────────────────────

/**
 * Connect a Steam account to a user.
 * Accepts a raw steamId64 or a vanity URL.
 * Throws if profile is private.
 */
export async function connectSteam(
  userId: string,
  steamIdOrVanityUrl: string,
): Promise<SteamConnectResult> {
  try {
    const input = steamIdOrVanityUrl.trim();

    console.log('[steam] connectSteam input:', input);

    let steamId: string | null = null;

    if (isSteamId64(input)) {
      // Raw 17-digit SteamID64
      steamId = input;
      console.log('[steam] detected raw SteamID64:', steamId);
    } else {
      // /profiles/STEAMID64/ URL → extract the numeric ID directly
      const profilesMatch = input.match(/steamcommunity\.com\/profiles\/(\d{17})\/?/i);
      if (profilesMatch) {
        steamId = profilesMatch[1];
        console.log('[steam] extracted SteamID64 from /profiles/ URL:', steamId);
      } else {
        // /id/vanityname/ URL → strip to vanity name and resolve
        const vanity = input
          .replace(/^https?:\/\/steamcommunity\.com\/id\//i, '')
          .replace(/\/$/, '');
        console.log('[steam] resolving vanity URL:', vanity);
        steamId = await resolveVanityUrl(vanity);
        console.log('[steam] resolveVanityUrl result:', steamId);
      }
    }

    if (!steamId) {
      console.log('[steam] steamId could not be resolved, returning error');
      return { success: false, error: 'No se encontró el perfil de Steam.' };
    }

    console.log('[steam] STEAM_API_KEY set:', !!process.env.STEAM_API_KEY);
    console.log('[steam] calling getPlayerSummary for:', steamId);
    const summary = await getPlayerSummary(steamId);
    console.log('[steam] getPlayerSummary result:', summary);
    if (!summary) {
      return { success: false, error: 'No se pudo obtener el perfil de Steam.' };
    }

    // communityvisibilitystate: 1 = private, 2 = friends only, 3 = public
    if (summary.communityvisibilitystate !== 3) {
      return {
        success: false,
        error: 'Tu perfil de Steam debe ser público para conectarlo.',
      };
    }

    // Upsert the SteamProfile
    await db.steamProfile.upsert({
      where: { userId },
      create: {
        userId,
        steamId,
        personaName: summary.personaname,
        avatarUrl: summary.avatarfull,
        profileUrl: summary.profileurl,
        isPublic: true,
      },
      update: {
        steamId,
        personaName: summary.personaname,
        avatarUrl: summary.avatarfull,
        profileUrl: summary.profileurl,
        isPublic: true,
      },
    });

    // Initial library sync
    const syncResult = await syncSteamLibrary(userId);
    const gamesCount = syncResult.success ? syncResult.synced : 0;

    return { success: true, steamId, personaName: summary.personaname, gamesCount };
  } catch (err) {
    console.error('[steam] connectSteam error:', err);
    if (err instanceof SteamPrivateProfileError) {
      return { success: false, error: 'Tu perfil de Steam es privado.' };
    }
    return { success: false, error: 'Error al conectar con Steam. Intentá de nuevo.' };
  }
}

/**
 * Sync the Steam library for a user.
 * Upserts SteamGame + SteamLibraryEntry rows.
 */
export async function syncSteamLibrary(userId: string): Promise<SteamSyncResult> {
  try {
    const profile = await db.steamProfile.findUnique({ where: { userId } });
    if (!profile) {
      return { success: false, error: 'No hay perfil de Steam conectado.' };
    }

    let games: SteamOwnedGame[];
    try {
      games = await getOwnedGames(profile.steamId);
    } catch (err) {
      if (err instanceof SteamPrivateProfileError) {
        await db.steamProfile.update({
          where: { userId },
          data: { isPublic: false },
        });
        return { success: false, error: 'El perfil de Steam se volvió privado.' };
      }
      throw err;
    }

    const now = new Date();

    // Upsert each game + library entry
    await Promise.all(
      games.map(async (game) => {
        const appIdStr = String(game.appid);
        const headerUrl = steamHeaderImageUrl(game.appid);
        const iconUrl = game.img_icon_url ? steamIconUrl(game.appid, game.img_icon_url) : null;

        const steamGame = await db.steamGame.upsert({
          where: { steamAppId: appIdStr },
          create: {
            steamAppId: appIdStr,
            name: game.name,
            headerImageUrl: headerUrl,
            iconUrl,
          },
          update: {
            name: game.name,
            headerImageUrl: headerUrl,
            iconUrl,
          },
        });

        const lastPlayed =
          game.rtime_last_played && game.rtime_last_played > 0
            ? new Date(game.rtime_last_played * 1000)
            : null;

        await db.steamLibraryEntry.upsert({
          where: { userId_appId: { userId, appId: appIdStr } },
          create: {
            userId,
            steamGameId: steamGame.id,
            appId: appIdStr,
            playtimeForever: game.playtime_forever,
            playtime2Weeks: game.playtime_2weeks ?? null,
            lastPlayed,
            syncedAt: now,
          },
          update: {
            playtimeForever: game.playtime_forever,
            playtime2Weeks: game.playtime_2weeks ?? null,
            lastPlayed,
            syncedAt: now,
          },
        });
      }),
    );

    // Update syncedAt on the profile
    await db.steamProfile.update({
      where: { userId },
      data: { syncedAt: now, isPublic: true },
    });

    return { success: true, synced: games.length };
  } catch (err) {
    console.error('[steam] syncSteamLibrary error:', err);
    return { success: false, error: 'Error al sincronizar la biblioteca de Steam.' };
  }
}

/**
 * Disconnect Steam from a user account.
 * Deletes SteamProfile and all library entries.
 */
export async function disconnectSteam(userId: string): Promise<{ success: boolean }> {
  try {
    await db.steamLibraryEntry.deleteMany({ where: { userId } });
    await db.steamProfile.delete({ where: { userId } });
    return { success: true };
  } catch (err) {
    console.error('[steam] disconnectSteam error:', err);
    return { success: false };
  }
}

/**
 * Get the Steam library for a user, sorted by playtime (descending).
 */
export async function getSteamLibrary(
  userId: string,
  options?: { limit?: number; offset?: number },
): Promise<SteamLibraryEntry[]> {
  try {
    const entries = await db.steamLibraryEntry.findMany({
      where: { userId },
      include: { steamGame: true },
      orderBy: { playtimeForever: 'desc' },
      take: options?.limit,
      skip: options?.offset,
    });
    return entries;
  } catch (err) {
    console.error('[steam] getSteamLibrary error:', err);
    return [];
  }
}

/**
 * Get aggregate Steam stats for a user.
 */
export async function getSteamStats(userId: string): Promise<SteamStats | null> {
  try {
    const [entries, profile] = await Promise.all([
      db.steamLibraryEntry.findMany({
        where: { userId },
        include: { steamGame: true },
        orderBy: { playtimeForever: 'desc' },
      }),
      db.steamProfile.findUnique({ where: { userId } }),
    ]);

    if (!profile) return null;

    const totalGames = entries.length;
    const totalMinutes = entries.reduce((sum, e) => sum + e.playtimeForever, 0);
    const minutes2Weeks = entries.reduce((sum, e) => sum + (e.playtime2Weeks ?? 0), 0);

    const mostPlayed = entries[0] ?? null;
    const mostRecent =
      entries
        .filter((e) => e.lastPlayed !== null)
        .sort((a, b) => b.lastPlayed!.getTime() - a.lastPlayed!.getTime())
        .at(0) ?? null;

    return {
      totalGames,
      totalHours: Math.round(totalMinutes / 60),
      hours2Weeks: Math.round(minutes2Weeks / 60),
      mostPlayedGame: mostPlayed
        ? { name: mostPlayed.steamGame.name, hours: Math.round(mostPlayed.playtimeForever / 60) }
        : null,
      mostRecentGame: mostRecent
        ? {
            name: mostRecent.steamGame.name,
            appId: mostRecent.appId,
            headerImageUrl: mostRecent.steamGame.headerImageUrl,
          }
        : null,
    };
  } catch (err) {
    console.error('[steam] getSteamStats error:', err);
    return null;
  }
}

/**
 * Get the recently played Steam games (via Steam API directly, not DB).
 */
export async function getRecentlyPlayedFromApi(userId: string): Promise<SteamRecentlyPlayedGame[]> {
  try {
    const profile = await db.steamProfile.findUnique({ where: { userId } });
    if (!profile) return [];
    return await getRecentlyPlayedGames(profile.steamId, 10);
  } catch (err) {
    console.error('[steam] getRecentlyPlayedFromApi error:', err);
    return [];
  }
}
