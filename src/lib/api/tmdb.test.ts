import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { searchMovies, searchTV, normaliseMovie, normaliseTV, posterUrl } from './tmdb';

// Minimal TMDB fixtures
const MOVIE = {
  id: 550,
  title: 'Fight Club',
  release_date: '1999-10-15',
  poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
  overview: 'A ticking-time-bomb insomniac.',
  vote_average: 8.4,
  genre_ids: [18, 53],
};

const TV_SHOW = {
  id: 1396,
  name: 'Breaking Bad',
  first_air_date: '2008-01-20',
  poster_path: '/ggFHVNu6YYI5L9pCfOacjizRGt.jpg',
  overview: 'Chemistry teacher turned drug lord.',
  vote_average: 9.5,
};

const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch);
  process.env.TMDB_ACCESS_TOKEN = 'test-token';
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('posterUrl', () => {
  it('returns full URL for a path', () => {
    expect(posterUrl('/abc.jpg')).toBe('https://image.tmdb.org/t/p/w500/abc.jpg');
  });

  it('returns null for null input', () => {
    expect(posterUrl(null)).toBeNull();
  });
});

describe('searchMovies', () => {
  it('returns empty array for short queries', async () => {
    const result = await searchMovies('a');
    expect(result).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('fetches and returns movies', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [MOVIE] }),
    });

    const result = await searchMovies('fight club');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Fight Club');
    expect(mockFetch).toHaveBeenCalledOnce();

    const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/search/movie');
    expect(url).toContain('query=fight+club');
    expect((options.headers as Record<string, string>)['Authorization']).toBe('Bearer test-token');
  });

  it('throws when TMDB_ACCESS_TOKEN is missing', async () => {
    delete process.env.TMDB_ACCESS_TOKEN;
    await expect(searchMovies('matrix')).rejects.toThrow('TMDB_ACCESS_TOKEN');
  });

  it('throws on non-ok response', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 401, statusText: 'Unauthorized' });
    await expect(searchMovies('matrix')).rejects.toThrow('TMDB 401');
  });
});

describe('searchTV', () => {
  it('returns empty array for short queries', async () => {
    expect(await searchTV('x')).toEqual([]);
  });

  it('fetches and returns TV shows', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [TV_SHOW] }),
    });

    const result = await searchTV('breaking bad');
    expect(result[0].name).toBe('Breaking Bad');
  });
});

describe('normaliseMovie', () => {
  it('normalises a TMDB movie to the shared format', () => {
    const result = normaliseMovie(MOVIE);
    expect(result.externalId).toBe(550);
    expect(result.title).toBe('Fight Club');
    expect(result.year).toBe('1999');
    expect(result.posterUrl).toContain('/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg');
    expect(result.mediaType).toBe('movie');
    expect(result.metadata.rating).toBe(8.4);
  });

  it('returns null posterUrl when poster_path is null', () => {
    const result = normaliseMovie({ ...MOVIE, poster_path: null });
    expect(result.posterUrl).toBeNull();
  });

  it('returns null year when release_date is empty', () => {
    const result = normaliseMovie({ ...MOVIE, release_date: '' });
    expect(result.year).toBeNull();
  });
});

describe('normaliseTV', () => {
  it('normalises a TMDB TV show', () => {
    const result = normaliseTV(TV_SHOW);
    expect(result.externalId).toBe(1396);
    expect(result.title).toBe('Breaking Bad');
    expect(result.year).toBe('2008');
    expect(result.mediaType).toBe('tv');
  });
});
