import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockDb = vi.hoisted(() => ({
  steamProfile: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  steamGame: {
    upsert: vi.fn(),
  },
  steamLibraryEntry: {
    upsert: vi.fn(),
    findMany: vi.fn(),
    deleteMany: vi.fn(),
    count: vi.fn(),
  },
}));

vi.mock('@/lib/db', () => ({ db: mockDb }));

const mockSteam = vi.hoisted(() => ({
  resolveVanityUrl: vi.fn(),
  getPlayerSummary: vi.fn(),
  getOwnedGames: vi.fn(),
  getRecentlyPlayedGames: vi.fn(),
  SteamPrivateProfileError: class SteamPrivateProfileError extends Error {
    constructor() {
      super('Steam profile is private');
      this.name = 'SteamPrivateProfileError';
    }
  },
  steamHeaderImageUrl: vi.fn((appId: number) => `https://cdn/apps/${appId}/header.jpg`),
  steamIconUrl: vi.fn((appId: number, hash: string) => `https://media/apps/${appId}/${hash}.jpg`),
}));

vi.mock('@/lib/steam/steam', () => mockSteam);

// ─── Imports (after mocks) ────────────────────────────────────────────────────

import { connectSteam, syncSteamLibrary, disconnectSteam, getSteamStats } from './steam';

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('steam actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ─── connectSteam ─────────────────────────────────────────────────────────

  describe('connectSteam', () => {
    it('connects a public steam profile by steamId64', async () => {
      mockSteam.getPlayerSummary.mockResolvedValue({
        steamid: '76561198000000001',
        personaname: 'TestUser',
        profileurl: 'https://steamcommunity.com/id/testuser/',
        avatarfull: 'https://avatars.example.com/full.jpg',
        communityvisibilitystate: 3,
      });

      mockDb.steamProfile.upsert.mockResolvedValue({
        userId: 'user-1',
        steamId: '76561198000000001',
        personaName: 'TestUser',
      });

      // syncSteamLibrary will call getOwnedGames
      mockDb.steamProfile.findUnique.mockResolvedValue({
        userId: 'user-1',
        steamId: '76561198000000001',
      });
      mockSteam.getOwnedGames.mockResolvedValue([
        { appid: 440, name: 'TF2', playtime_forever: 1200 },
      ]);
      mockDb.steamGame.upsert.mockResolvedValue({
        id: 'game-1',
        steamAppId: '440',
        name: 'TF2',
      });
      mockDb.steamLibraryEntry.upsert.mockResolvedValue({ id: 'entry-1' });
      mockDb.steamProfile.update.mockResolvedValue({});

      const result = await connectSteam('user-1', '76561198000000001');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.steamId).toBe('76561198000000001');
        expect(result.personaName).toBe('TestUser');
        expect(result.gamesCount).toBe(1);
      }
    });

    it('resolves vanity URL before connecting', async () => {
      mockSteam.resolveVanityUrl.mockResolvedValue('76561198000000002');
      mockSteam.getPlayerSummary.mockResolvedValue({
        steamid: '76561198000000002',
        personaname: 'VanityUser',
        profileurl: '',
        avatarfull: '',
        communityvisibilitystate: 3,
      });

      mockDb.steamProfile.upsert.mockResolvedValue({});
      mockDb.steamProfile.findUnique.mockResolvedValue({
        userId: 'user-2',
        steamId: '76561198000000002',
      });
      mockSteam.getOwnedGames.mockResolvedValue([]);
      mockDb.steamProfile.update.mockResolvedValue({});

      const result = await connectSteam('user-2', 'vanityuser');

      expect(mockSteam.resolveVanityUrl).toHaveBeenCalledWith('vanityuser');
      expect(result.success).toBe(true);
    });

    it('returns error for private profile', async () => {
      mockSteam.getPlayerSummary.mockResolvedValue({
        steamid: '76561198000000003',
        personaname: 'PrivateUser',
        profileurl: '',
        avatarfull: '',
        communityvisibilitystate: 1,
      });

      const result = await connectSteam('user-3', '76561198000000003');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('público');
      }
    });

    it('returns error when vanity URL not found', async () => {
      mockSteam.resolveVanityUrl.mockResolvedValue(null);

      const result = await connectSteam('user-4', 'notfound');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('encontró');
      }
    });

    it('strips steamcommunity.com URL and extracts vanity name', async () => {
      mockSteam.resolveVanityUrl.mockResolvedValue('76561198000000005');
      mockSteam.getPlayerSummary.mockResolvedValue({
        steamid: '76561198000000005',
        personaname: 'URLUser',
        profileurl: '',
        avatarfull: '',
        communityvisibilitystate: 3,
      });
      mockDb.steamProfile.upsert.mockResolvedValue({});
      mockDb.steamProfile.findUnique.mockResolvedValue({
        userId: 'user-5',
        steamId: '76561198000000005',
      });
      mockSteam.getOwnedGames.mockResolvedValue([]);
      mockDb.steamProfile.update.mockResolvedValue({});

      await connectSteam('user-5', 'https://steamcommunity.com/id/urluser/');

      expect(mockSteam.resolveVanityUrl).toHaveBeenCalledWith('urluser');
    });
  });

  // ─── syncSteamLibrary ─────────────────────────────────────────────────────

  describe('syncSteamLibrary', () => {
    it('returns error if no steam profile connected', async () => {
      mockDb.steamProfile.findUnique.mockResolvedValue(null);

      const result = await syncSteamLibrary('user-no-steam');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('perfil de Steam');
      }
    });

    it('syncs library and returns game count', async () => {
      mockDb.steamProfile.findUnique.mockResolvedValue({
        userId: 'user-1',
        steamId: '76561198000000001',
      });

      mockSteam.getOwnedGames.mockResolvedValue([
        { appid: 440, name: 'TF2', playtime_forever: 1200, img_icon_url: 'abc' },
        { appid: 730, name: 'CS:GO', playtime_forever: 600, playtime_2weeks: 120 },
      ]);

      mockDb.steamGame.upsert
        .mockResolvedValueOnce({ id: 'game-1', steamAppId: '440', name: 'TF2' })
        .mockResolvedValueOnce({ id: 'game-2', steamAppId: '730', name: 'CS:GO' });

      mockDb.steamLibraryEntry.upsert.mockResolvedValue({ id: 'entry-1' });
      mockDb.steamProfile.update.mockResolvedValue({});

      const result = await syncSteamLibrary('user-1');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.synced).toBe(2);
      }
      expect(mockDb.steamGame.upsert).toHaveBeenCalledTimes(2);
      expect(mockDb.steamLibraryEntry.upsert).toHaveBeenCalledTimes(2);
    });

    it('marks profile as private when profile becomes private', async () => {
      mockDb.steamProfile.findUnique.mockResolvedValue({
        userId: 'user-1',
        steamId: '76561198000000001',
      });

      mockSteam.getOwnedGames.mockRejectedValue(new mockSteam.SteamPrivateProfileError());
      mockDb.steamProfile.update.mockResolvedValue({});

      const result = await syncSteamLibrary('user-1');

      expect(result.success).toBe(false);
      expect(mockDb.steamProfile.update).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        data: { isPublic: false },
      });
    });
  });

  // ─── disconnectSteam ──────────────────────────────────────────────────────

  describe('disconnectSteam', () => {
    it('deletes profile and entries', async () => {
      mockDb.steamLibraryEntry.deleteMany.mockResolvedValue({ count: 5 });
      mockDb.steamProfile.delete.mockResolvedValue({});

      const result = await disconnectSteam('user-1');

      expect(result.success).toBe(true);
      expect(mockDb.steamLibraryEntry.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      });
      expect(mockDb.steamProfile.delete).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      });
    });
  });

  // ─── getSteamStats ────────────────────────────────────────────────────────

  describe('getSteamStats', () => {
    it('returns null if no steam profile', async () => {
      mockDb.steamLibraryEntry.findMany.mockResolvedValue([]);
      mockDb.steamProfile.findUnique.mockResolvedValue(null);

      const result = await getSteamStats('user-no-steam');
      expect(result).toBeNull();
    });

    it('calculates hours correctly from minutes', async () => {
      mockDb.steamProfile.findUnique.mockResolvedValue({ userId: 'user-1', steamId: '123' });

      mockDb.steamLibraryEntry.findMany.mockResolvedValue([
        {
          id: 'entry-1',
          appId: '440',
          playtimeForever: 3600, // 60h
          playtime2Weeks: 120, // 2h
          lastPlayed: new Date('2024-01-10'),
          steamGame: {
            id: 'g1',
            steamAppId: '440',
            name: 'TF2',
            headerImageUrl: null,
            iconUrl: null,
          },
        },
        {
          id: 'entry-2',
          appId: '730',
          playtimeForever: 1800, // 30h
          playtime2Weeks: 60, // 1h
          lastPlayed: new Date('2024-01-15'),
          steamGame: {
            id: 'g2',
            steamAppId: '730',
            name: 'CS:GO',
            headerImageUrl: 'http://img',
            iconUrl: null,
          },
        },
      ]);

      const result = await getSteamStats('user-1');

      expect(result).not.toBeNull();
      expect(result!.totalGames).toBe(2);
      expect(result!.totalHours).toBe(90); // (3600+1800)/60
      expect(result!.hours2Weeks).toBe(3); // (120+60)/60
      expect(result!.mostPlayedGame?.name).toBe('TF2');
      expect(result!.mostPlayedGame?.hours).toBe(60);
      expect(result!.mostRecentGame?.name).toBe('CS:GO'); // newer lastPlayed
    });

    it('handles entries with no lastPlayed', async () => {
      mockDb.steamProfile.findUnique.mockResolvedValue({ userId: 'user-1', steamId: '123' });

      mockDb.steamLibraryEntry.findMany.mockResolvedValue([
        {
          id: 'entry-1',
          appId: '440',
          playtimeForever: 600,
          playtime2Weeks: null,
          lastPlayed: null,
          steamGame: {
            id: 'g1',
            steamAppId: '440',
            name: 'TF2',
            headerImageUrl: null,
            iconUrl: null,
          },
        },
      ]);

      const result = await getSteamStats('user-1');
      expect(result!.mostRecentGame).toBeNull();
      expect(result!.hours2Weeks).toBe(0);
    });
  });
});
