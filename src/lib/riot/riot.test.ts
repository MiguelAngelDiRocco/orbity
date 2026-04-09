import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getAccountByRiotId,
  getLolSummoner,
  getLolRanked,
  getLolChampionMastery,
  getValMatchList,
  RiotError,
  _resetChampionCacheForTesting,
} from './riot';

// ─── fetch mock ───────────────────────────────────────────────────────────────

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function mockOk(body: unknown) {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve(body),
  } as Response);
}

function mockError(status: number) {
  return Promise.resolve({
    ok: false,
    status,
    json: () => Promise.resolve({ status: { message: 'error' } }),
  } as Response);
}

// ─── Setup ────────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.resetAllMocks();
  _resetChampionCacheForTesting();
  process.env.RIOT_API_KEY = 'test-key';
});

afterEach(() => {
  delete process.env.RIOT_API_KEY;
});

// ─── getAccountByRiotId ───────────────────────────────────────────────────────

describe('getAccountByRiotId', () => {
  it('returns account data on success', async () => {
    mockFetch.mockReturnValueOnce(
      mockOk({ puuid: 'abc-123', gameName: 'mozarto', tagLine: '5525' }),
    );

    const result = await getAccountByRiotId('mozarto', '5525');

    expect(result).toEqual({ puuid: 'abc-123', gameName: 'mozarto', tagLine: '5525' });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/riot/account/v1/accounts/by-riot-id/mozarto/5525'),
      expect.objectContaining({ headers: { 'X-Riot-Token': 'test-key' } }),
    );
  });

  it('throws RiotError NOT_FOUND on 404', async () => {
    mockFetch.mockReturnValueOnce(mockError(404));

    await expect(getAccountByRiotId('nobody', '0000')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('throws RiotError KEY_EXPIRED on 403', async () => {
    mockFetch.mockReturnValueOnce(mockError(403));

    const err = await getAccountByRiotId('x', 'y').catch((e) => e);
    expect(err).toBeInstanceOf(RiotError);
    expect(err.code).toBe('KEY_EXPIRED');
    expect(err.message).toContain('developer.riotgames.com');
  });

  it('throws RiotError NO_KEY when RIOT_API_KEY is absent', async () => {
    delete process.env.RIOT_API_KEY;
    const err = await getAccountByRiotId('x', 'y').catch((e) => e);
    expect(err).toBeInstanceOf(RiotError);
    expect(err.code).toBe('NO_KEY');
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('retries up to 3 times on 429 then throws', async () => {
    // Stub setTimeout to fire immediately so retries don't slow down the test
    vi.spyOn(global, 'setTimeout').mockImplementation((fn: () => void) => {
      fn();
      return 0 as unknown as ReturnType<typeof setTimeout>;
    });

    mockFetch
      .mockReturnValueOnce(mockError(429)) // attempt 1 → retry
      .mockReturnValueOnce(mockError(429)) // attempt 2 → retry
      .mockReturnValueOnce(mockError(429)) // attempt 3 → retry
      .mockReturnValueOnce(mockError(500)); // attempt 4 → exceed max, throw

    const err = await getAccountByRiotId('x', 'y').catch((e) => e);

    expect(err).toBeInstanceOf(RiotError);
    expect(err.code).toBe('UPSTREAM_ERROR');
    // 1 initial + 3 retries = 4 total calls
    expect(mockFetch).toHaveBeenCalledTimes(4);

    vi.restoreAllMocks();
  });
});

// ─── getLolSummoner ───────────────────────────────────────────────────────────

describe('getLolSummoner', () => {
  it('returns summoner data', async () => {
    const summoner = {
      id: 'sum-id',
      accountId: 'acc-id',
      puuid: 'puuid-abc',
      profileIconId: 123,
      summonerLevel: 200,
      name: 'mozarto',
    };
    mockFetch.mockReturnValueOnce(mockOk(summoner));

    const result = await getLolSummoner('puuid-abc');
    expect(result).toEqual(summoner);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/lol/summoner/v4/summoners/by-puuid/puuid-abc'),
      expect.anything(),
    );
  });
});

// ─── getLolRanked ─────────────────────────────────────────────────────────────

describe('getLolRanked', () => {
  it('returns RANKED_SOLO_5x5 entry', async () => {
    mockFetch.mockReturnValueOnce(
      mockOk([
        {
          queueType: 'RANKED_FLEX_SR',
          tier: 'SILVER',
          rank: 'I',
          leaguePoints: 10,
          wins: 5,
          losses: 5,
        },
        {
          queueType: 'RANKED_SOLO_5x5',
          tier: 'GOLD',
          rank: 'II',
          leaguePoints: 75,
          wins: 30,
          losses: 20,
        },
      ]),
    );

    const result = await getLolRanked('sum-id');
    expect(result?.tier).toBe('GOLD');
    expect(result?.rank).toBe('II');
    expect(result?.leaguePoints).toBe(75);
  });

  it('returns null when no solo queue entry', async () => {
    mockFetch.mockReturnValueOnce(mockOk([]));
    const result = await getLolRanked('sum-id');
    expect(result).toBeNull();
  });
});

// ─── getLolChampionMastery ────────────────────────────────────────────────────

describe('getLolChampionMastery', () => {
  it('returns mastery list with custom count', async () => {
    const masteries = [
      { championId: 64, championLevel: 7, championPoints: 200000 },
      { championId: 238, championLevel: 6, championPoints: 100000 },
    ];
    mockFetch.mockReturnValueOnce(mockOk(masteries));

    const result = await getLolChampionMastery('puuid-abc', 2);
    expect(result).toHaveLength(2);
    expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('count=2'), expect.anything());
  });
});

// ─── getValMatchList ──────────────────────────────────────────────────────────

describe('getValMatchList', () => {
  it('returns match list', async () => {
    mockFetch.mockReturnValueOnce(
      mockOk({
        puuid: 'puuid-abc',
        history: [{ matchId: 'match-1', gameStartTimeMillis: 0, queueId: 'competitive' }],
      }),
    );

    const result = await getValMatchList('puuid-abc');
    expect(result.history).toHaveLength(1);
  });
});
