import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── DB mock ──────────────────────────────────────────────────────────────────

const mockDb = vi.hoisted(() => ({
  riotAccount: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  riotGameStats: {
    upsert: vi.fn(),
    findMany: vi.fn(),
    deleteMany: vi.fn(),
  },
  riotChampionMastery: {
    upsert: vi.fn(),
    findMany: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock('@/lib/db', () => ({ db: mockDb }));

// ─── Riot API mock ────────────────────────────────────────────────────────────

const mockRiot = vi.hoisted(() => ({
  getAccountByRiotId: vi.fn(),
  getLolSummoner: vi.fn(),
  getLolRanked: vi.fn(),
  getLolChampionMastery: vi.fn(),
  getTftSummoner: vi.fn(),
  getTftRanked: vi.fn(),
  getTftChampionMastery: vi.fn(),
  getValMatchList: vi.fn(),
  getChampionData: vi.fn(),
  RiotError: class RiotError extends Error {
    code: string;
    constructor(message: string, code: string) {
      super(message);
      this.name = 'RiotError';
      this.code = code;
    }
  },
}));

vi.mock('@/lib/riot/riot', () => mockRiot);

// ─── Imports (after mocks) ────────────────────────────────────────────────────

import { connectRiot, syncRiotData, disconnectRiot, getRiotStats } from './riot';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const PUUID = 'puuid-abc-123';
const USER_ID = 'user-1';

const mockSummoner = {
  id: 'sum-id',
  accountId: 'acc-id',
  puuid: PUUID,
  profileIconId: 100,
  summonerLevel: 150,
  name: 'mozarto',
};

const mockRanked = {
  queueType: 'RANKED_SOLO_5x5',
  tier: 'GOLD',
  rank: 'II',
  leaguePoints: 75,
  wins: 30,
  losses: 20,
};

const mockMasteries = [
  { championId: 64, championLevel: 7, championPoints: 200000 },
  { championId: 238, championLevel: 6, championPoints: 100000 },
];

// ─── connectRiot ──────────────────────────────────────────────────────────────

describe('connectRiot', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mockRiot.getAccountByRiotId.mockResolvedValue({
      puuid: PUUID,
      gameName: 'mozarto',
      tagLine: '5525',
    });
    mockDb.riotAccount.upsert.mockResolvedValue({});
    mockDb.riotAccount.findUnique.mockResolvedValue({ userId: USER_ID, puuid: PUUID });
    mockDb.riotAccount.update.mockResolvedValue({});
    mockRiot.getChampionData.mockResolvedValue(new Map());

    // Happy-path: LoL succeeds, TFT succeeds, Valorant succeeds
    mockRiot.getLolSummoner.mockResolvedValue(mockSummoner);
    mockRiot.getLolRanked.mockResolvedValue(mockRanked);
    mockRiot.getLolChampionMastery.mockResolvedValue(mockMasteries);
    mockRiot.getTftSummoner.mockResolvedValue({ ...mockSummoner, id: 'tft-sum' });
    mockRiot.getTftRanked.mockResolvedValue({
      queueType: 'RANKED_TFT',
      tier: 'PLATINUM',
      rank: 'I',
      leaguePoints: 20,
      wins: 50,
      losses: 40,
    });
    mockRiot.getTftChampionMastery.mockResolvedValue([]);
    mockRiot.getValMatchList.mockResolvedValue({ puuid: PUUID, history: [] });
    mockDb.riotGameStats.upsert.mockResolvedValue({});
    mockDb.riotChampionMastery.upsert.mockResolvedValue({});
  });

  it('returns success with gameName, tagLine, and found games', async () => {
    const result = await connectRiot(USER_ID, 'mozarto', '5525');

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.gameName).toBe('mozarto');
    expect(result.tagLine).toBe('5525');
    expect(result.gamesFound).toContain('lol');
    expect(result.gamesFound).toContain('tft');
    expect(result.gamesFound).toContain('valorant');
  });

  it('upserts RiotAccount with correct data', async () => {
    await connectRiot(USER_ID, 'mozarto', '5525');

    expect(mockDb.riotAccount.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: USER_ID },
        create: expect.objectContaining({ puuid: PUUID, gameName: 'mozarto', tagLine: '5525' }),
      }),
    );
  });

  it('returns failure when getAccountByRiotId throws RiotError', async () => {
    mockRiot.getAccountByRiotId.mockRejectedValue(
      new mockRiot.RiotError('Cuenta no encontrada', 'NOT_FOUND'),
    );

    const result = await connectRiot(USER_ID, 'nobody', '0000');
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error).toBe('Cuenta no encontrada');
  });

  it('returns failure on unexpected error', async () => {
    mockRiot.getAccountByRiotId.mockRejectedValue(new Error('network error'));

    const result = await connectRiot(USER_ID, 'x', 'y');
    expect(result.success).toBe(false);
  });
});

// ─── syncRiotData ─────────────────────────────────────────────────────────────

describe('syncRiotData', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockDb.riotAccount.findUnique.mockResolvedValue({ userId: USER_ID, puuid: PUUID });
    mockDb.riotAccount.update.mockResolvedValue({});
    mockRiot.getChampionData.mockResolvedValue(
      new Map([[64, { name: 'Lee Sin', imgUrl: 'https://ddragon/LeeSin.png' }]]),
    );
    mockRiot.getLolSummoner.mockResolvedValue(mockSummoner);
    mockRiot.getLolRanked.mockResolvedValue(mockRanked);
    mockRiot.getLolChampionMastery.mockResolvedValue(mockMasteries);
    mockRiot.getTftSummoner.mockResolvedValue({ ...mockSummoner, id: 'tft-sum' });
    mockRiot.getTftRanked.mockResolvedValue(null);
    mockRiot.getTftChampionMastery.mockResolvedValue([]);
    mockRiot.getValMatchList.mockRejectedValue(new Error('not found'));
    mockDb.riotGameStats.upsert.mockResolvedValue({});
    mockDb.riotChampionMastery.upsert.mockResolvedValue({});
  });

  it('returns success with gamesFound when LoL and TFT succeed', async () => {
    const result = await syncRiotData(USER_ID);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.gamesFound).toContain('lol');
    expect(result.gamesFound).toContain('tft');
    // Valorant failed → not in gamesFound
    expect(result.gamesFound).not.toContain('valorant');
  });

  it('returns failure when no RiotAccount exists', async () => {
    mockDb.riotAccount.findUnique.mockResolvedValue(null);
    const result = await syncRiotData(USER_ID);
    expect(result.success).toBe(false);
  });

  it('continues with remaining games if one fails', async () => {
    mockRiot.getLolSummoner.mockRejectedValue(new Error('lol api down'));

    const result = await syncRiotData(USER_ID);
    expect(result.success).toBe(true);
    if (!result.success) return;
    // LoL failed → not in gamesFound, TFT still works
    expect(result.gamesFound).not.toContain('lol');
    expect(result.gamesFound).toContain('tft');
  });

  it('upserts champion mastery with champion name from Data Dragon', async () => {
    await syncRiotData(USER_ID);

    expect(mockDb.riotChampionMastery.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ championName: 'Lee Sin', championId: 64 }),
      }),
    );
  });
});

// ─── disconnectRiot ───────────────────────────────────────────────────────────

describe('disconnectRiot', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockDb.riotChampionMastery.deleteMany.mockResolvedValue({ count: 5 });
    mockDb.riotGameStats.deleteMany.mockResolvedValue({ count: 2 });
    mockDb.riotAccount.delete.mockResolvedValue({});
  });

  it('deletes all riot data and returns success', async () => {
    const result = await disconnectRiot(USER_ID);
    expect(result.success).toBe(true);
    expect(mockDb.riotChampionMastery.deleteMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
    });
    expect(mockDb.riotGameStats.deleteMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    expect(mockDb.riotAccount.delete).toHaveBeenCalledWith({ where: { userId: USER_ID } });
  });

  it('returns failure on DB error', async () => {
    mockDb.riotAccount.delete.mockRejectedValue(new Error('db error'));
    const result = await disconnectRiot(USER_ID);
    expect(result.success).toBe(false);
  });
});

// ─── getRiotStats ─────────────────────────────────────────────────────────────

describe('getRiotStats', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns null account and empty stats when not connected', async () => {
    mockDb.riotAccount.findUnique.mockResolvedValue(null);
    mockDb.riotGameStats.findMany.mockResolvedValue([]);
    mockDb.riotChampionMastery.findMany.mockResolvedValue([]);

    const result = await getRiotStats(USER_ID);
    expect(result.account).toBeNull();
    expect(result.stats).toHaveLength(0);
  });

  it('returns stats with nested masteries grouped by game', async () => {
    mockDb.riotAccount.findUnique.mockResolvedValue({
      gameName: 'mozarto',
      tagLine: '5525',
      syncedAt: new Date(),
    });
    mockDb.riotGameStats.findMany.mockResolvedValue([
      {
        game: 'lol',
        summonerName: 'mozarto',
        profileIconId: 100,
        summonerLevel: 150,
        rankedTier: 'GOLD',
        rankedRank: 'II',
        rankedLP: 75,
        wins: 30,
        losses: 20,
        syncedAt: new Date(),
      },
    ]);
    mockDb.riotChampionMastery.findMany.mockResolvedValue([
      {
        game: 'lol',
        championId: 64,
        championName: 'Lee Sin',
        championImg: null,
        masteryLevel: 7,
        masteryPoints: 200000,
      },
    ]);

    const result = await getRiotStats(USER_ID);
    expect(result.account?.gameName).toBe('mozarto');
    expect(result.stats).toHaveLength(1);
    expect(result.stats[0]!.masteries).toHaveLength(1);
    expect(result.stats[0]!.masteries[0]!.championName).toBe('Lee Sin');
  });
});
