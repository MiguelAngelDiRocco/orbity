import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { searchGames, normaliseGame, igdbCoverUrl, _resetTokenCacheForTesting } from './igdb';

const GAME: import('./igdb').IGDBGame = {
  id: 1942,
  name: 'The Witcher 3: Wild Hunt',
  cover: { id: 87, url: '//images.igdb.com/igdb/image/upload/t_thumb/co1234.jpg' },
  first_release_date: 1431993600, // 2015-05-19
  summary: 'An open-world RPG.',
  rating: 93.2,
  genres: [{ id: 12, name: 'Role-playing (RPG)' }],
};

const TOKEN_RESPONSE = { access_token: 'igdb-token', expires_in: 3600 };

const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch);
  process.env.TWITCH_CLIENT_ID = 'test-client-id';
  process.env.TWITCH_CLIENT_SECRET = 'test-client-secret';
  // Clear module-level token cache so each test starts fresh
  _resetTokenCacheForTesting();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  mockFetch.mockReset();
});

describe('igdbCoverUrl', () => {
  it('converts thumb URL to cover_big with https', () => {
    const url = '//images.igdb.com/igdb/image/upload/t_thumb/co1234.jpg';
    expect(igdbCoverUrl(url)).toBe(
      'https://images.igdb.com/igdb/image/upload/t_cover_big/co1234.jpg',
    );
  });

  it('returns null for undefined input', () => {
    expect(igdbCoverUrl(undefined)).toBeNull();
  });
});

describe('searchGames', () => {
  it('returns empty array for short queries', async () => {
    const result = await searchGames('a');
    expect(result).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('fetches token then games', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => TOKEN_RESPONSE })
      .mockResolvedValueOnce({ ok: true, json: async () => [GAME] });

    const result = await searchGames('witcher');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('The Witcher 3: Wild Hunt');

    // First call: token endpoint
    expect(mockFetch.mock.calls[0][0]).toContain('oauth2/token');
    // Second call: IGDB games endpoint
    expect(mockFetch.mock.calls[1][0]).toContain('igdb.com/v4/games');
    const [, options] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect((options.headers as Record<string, string>)['Authorization']).toBe('Bearer igdb-token');
    expect((options.headers as Record<string, string>)['Client-ID']).toBe('test-client-id');
  });

  it('throws when Twitch credentials are missing', async () => {
    delete process.env.TWITCH_CLIENT_ID;
    await expect(searchGames('zelda')).rejects.toThrow('TWITCH_CLIENT_ID');
  });

  it('throws on IGDB error response', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => TOKEN_RESPONSE })
      .mockResolvedValueOnce({ ok: false, status: 403, statusText: 'Forbidden' });

    await expect(searchGames('zelda')).rejects.toThrow('IGDB 403');
  });
});

describe('normaliseGame', () => {
  it('normalises an IGDB game to the shared format', () => {
    const result = normaliseGame(GAME);
    expect(result.externalId).toBe(1942);
    expect(result.title).toBe('The Witcher 3: Wild Hunt');
    expect(result.year).toBe('2015');
    expect(result.mediaType).toBe('game');
    expect(result.posterUrl).toContain('t_cover_big');
    expect(result.metadata.genres).toEqual(['Role-playing (RPG)']);
    // rating: Math.round(93.2) / 10 = 9.3
    expect(result.metadata.rating).toBe(9.3);
  });

  it('handles missing cover', () => {
    const result = normaliseGame({ ...GAME, cover: undefined });
    expect(result.posterUrl).toBeNull();
  });

  it('handles missing release date', () => {
    const result = normaliseGame({ ...GAME, first_release_date: undefined });
    expect(result.year).toBeNull();
  });
});
