import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  resolveVanityUrl,
  getPlayerSummary,
  getOwnedGames,
  getRecentlyPlayedGames,
  SteamPrivateProfileError,
  steamHeaderImageUrl,
  steamIconUrl,
} from './steam';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mockFetch(data: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
  });
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('steam client', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetAllMocks();
    process.env = { ...originalEnv, STEAM_API_KEY: 'test-key' };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  // ─── steamHeaderImageUrl / steamIconUrl ───────────────────────────────────

  describe('steamHeaderImageUrl', () => {
    it('builds correct CDN URL', () => {
      expect(steamHeaderImageUrl(440)).toBe(
        'https://cdn.akamai.steamstatic.com/steam/apps/440/header.jpg',
      );
    });

    it('accepts string appId', () => {
      expect(steamHeaderImageUrl('730')).toBe(
        'https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg',
      );
    });
  });

  describe('steamIconUrl', () => {
    it('builds correct icon URL', () => {
      expect(steamIconUrl(440, 'abc123')).toBe(
        'https://media.steampowered.com/steamcommunity/public/images/apps/440/abc123.jpg',
      );
    });
  });

  // ─── resolveVanityUrl ─────────────────────────────────────────────────────

  describe('resolveVanityUrl', () => {
    it('returns steamId on success', async () => {
      global.fetch = mockFetch({
        response: { success: 1, steamid: '76561198000000001' },
      });

      const result = await resolveVanityUrl('gaben');
      expect(result).toBe('76561198000000001');
    });

    it('returns null if vanity not found (success !== 1)', async () => {
      global.fetch = mockFetch({ response: { success: 42 } });

      const result = await resolveVanityUrl('notexist');
      expect(result).toBeNull();
    });

    it('returns null if STEAM_API_KEY is missing', async () => {
      process.env.STEAM_API_KEY = '';
      const result = await resolveVanityUrl('gaben');
      expect(result).toBeNull();
    });

    it('returns null on network error', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('network error'));
      const result = await resolveVanityUrl('gaben');
      expect(result).toBeNull();
    });
  });

  // ─── getPlayerSummary ─────────────────────────────────────────────────────

  describe('getPlayerSummary', () => {
    it('returns player summary', async () => {
      const player = {
        steamid: '76561198000000001',
        personaname: 'TestUser',
        profileurl: 'https://steamcommunity.com/id/testuser/',
        avatarfull: 'https://avatars.steamstatic.com/abc_full.jpg',
        communityvisibilitystate: 3,
      };

      global.fetch = mockFetch({ response: { players: [player] } });

      const result = await getPlayerSummary('76561198000000001');
      expect(result).toMatchObject({ personaname: 'TestUser', communityvisibilitystate: 3 });
    });

    it('returns null if player not found', async () => {
      global.fetch = mockFetch({ response: { players: [] } });
      const result = await getPlayerSummary('00000000000000000');
      expect(result).toBeNull();
    });

    it('returns null if API key missing', async () => {
      process.env.STEAM_API_KEY = '';
      const result = await getPlayerSummary('76561198000000001');
      expect(result).toBeNull();
    });
  });

  // ─── getOwnedGames ────────────────────────────────────────────────────────

  describe('getOwnedGames', () => {
    it('returns games list', async () => {
      const games = [
        { appid: 440, name: 'Team Fortress 2', playtime_forever: 1200 },
        { appid: 730, name: 'CS:GO', playtime_forever: 600, playtime_2weeks: 120 },
      ];

      global.fetch = mockFetch({ response: { game_count: 2, games } });

      const result = await getOwnedGames('76561198000000001');
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Team Fortress 2');
    });

    it('throws SteamPrivateProfileError on 403', async () => {
      global.fetch = mockFetch({}, 403);

      await expect(getOwnedGames('76561198000000001')).rejects.toThrow(SteamPrivateProfileError);
    });

    it('throws SteamPrivateProfileError when response has no games field', async () => {
      // Steam returns empty object for private profiles
      global.fetch = mockFetch({ response: {} });

      await expect(getOwnedGames('76561198000000001')).rejects.toThrow(SteamPrivateProfileError);
    });

    it('returns empty array if API key missing', async () => {
      process.env.STEAM_API_KEY = '';
      const result = await getOwnedGames('76561198000000001');
      expect(result).toEqual([]);
    });

    it('returns empty array on non-403 error', async () => {
      global.fetch = mockFetch({}, 500);
      const result = await getOwnedGames('76561198000000001');
      expect(result).toEqual([]);
    });
  });

  // ─── getRecentlyPlayedGames ───────────────────────────────────────────────

  describe('getRecentlyPlayedGames', () => {
    it('returns recently played games', async () => {
      const games = [{ appid: 730, name: 'CS:GO', playtime_2weeks: 120, playtime_forever: 600 }];

      global.fetch = mockFetch({ response: { total_count: 1, games } });

      const result = await getRecentlyPlayedGames('76561198000000001');
      expect(result).toHaveLength(1);
      expect(result[0].playtime_2weeks).toBe(120);
    });

    it('returns empty array when no recent games', async () => {
      global.fetch = mockFetch({ response: {} });
      const result = await getRecentlyPlayedGames('76561198000000001');
      expect(result).toEqual([]);
    });

    it('returns empty array if API key missing', async () => {
      process.env.STEAM_API_KEY = '';
      const result = await getRecentlyPlayedGames('76561198000000001');
      expect(result).toEqual([]);
    });
  });

  // ─── Retry logic ─────────────────────────────────────────────────────────

  describe('retry on 429', () => {
    it('retries and succeeds after 429', async () => {
      let calls = 0;
      global.fetch = vi.fn().mockImplementation(() => {
        calls++;
        if (calls < 2) {
          return Promise.resolve({ ok: false, status: 429, json: () => Promise.resolve({}) });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ response: { success: 1, steamid: '76561198000000001' } }),
        });
      });

      const result = await resolveVanityUrl('gaben');
      expect(result).toBe('76561198000000001');
      expect(calls).toBe(2);
    });
  });
});
