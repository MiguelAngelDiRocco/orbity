import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
  mockGameUpsert,
  mockSeriesUpsert,
  mockMovieUpsert,
  mockGameUpdate,
  mockSeriesUpdate,
  mockMovieUpdate,
  mockGameFindMany,
  mockSeriesFindMany,
  mockMovieFindMany,
} = vi.hoisted(() => ({
  mockGameUpsert: vi.fn(),
  mockSeriesUpsert: vi.fn(),
  mockMovieUpsert: vi.fn(),
  mockGameUpdate: vi.fn(),
  mockSeriesUpdate: vi.fn(),
  mockMovieUpdate: vi.fn(),
  mockGameFindMany: vi.fn(),
  mockSeriesFindMany: vi.fn(),
  mockMovieFindMany: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  db: {
    gameEntry: {
      upsert: mockGameUpsert,
      update: mockGameUpdate,
      findMany: mockGameFindMany,
    },
    seriesEntry: {
      upsert: mockSeriesUpsert,
      update: mockSeriesUpdate,
      findMany: mockSeriesFindMany,
    },
    movieEntry: {
      upsert: mockMovieUpsert,
      update: mockMovieUpdate,
      findMany: mockMovieFindMany,
    },
  },
}));

vi.mock('@/lib/gamification/on-library-action', () => ({
  onLibraryAdd: vi.fn().mockResolvedValue(null),
}));

import {
  addGame,
  addSeries,
  addMovie,
  updateGameEntry,
  removeGameEntry,
  removeSeriesEntry,
  removeMovieEntry,
  getGames,
  getSeries,
  getMovies,
  getLibrary,
} from './library';

const USER_ID = 'user-1';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('addGame', () => {
  it('upserts game with default BACKLOG status', async () => {
    const entry = { id: 'g1', igdbId: 1942, title: 'Witcher 3', status: 'BACKLOG' };
    mockGameUpsert.mockResolvedValueOnce(entry);

    const result = await addGame({ userId: USER_ID, igdbId: 1942, title: 'Witcher 3' });
    expect(result).toEqual(expect.objectContaining(entry));
    expect(mockGameUpsert).toHaveBeenCalledOnce();
    const call = mockGameUpsert.mock.calls[0][0] as { create: { status: string } };
    expect(call.create.status).toBe('BACKLOG');
  });

  it('upserts game with provided status', async () => {
    mockGameUpsert.mockResolvedValueOnce({ id: 'g2' });
    await addGame({ userId: USER_ID, igdbId: 1, title: 'Game', status: 'PLAYING' });
    const call = mockGameUpsert.mock.calls[0][0] as { create: { status: string } };
    expect(call.create.status).toBe('PLAYING');
  });

  it('clears deletedAt on upsert', async () => {
    mockGameUpsert.mockResolvedValueOnce({ id: 'g3' });
    await addGame({ userId: USER_ID, igdbId: 1, title: 'Game' });
    const call = mockGameUpsert.mock.calls[0][0] as { update: { deletedAt: null } };
    expect(call.update.deletedAt).toBeNull();
  });
});

describe('addSeries', () => {
  it('upserts series with default BACKLOG status', async () => {
    mockSeriesUpsert.mockResolvedValueOnce({ id: 's1' });
    await addSeries({ userId: USER_ID, tmdbId: 1396, title: 'Breaking Bad' });
    const call = mockSeriesUpsert.mock.calls[0][0] as { create: { status: string } };
    expect(call.create.status).toBe('BACKLOG');
  });
});

describe('addMovie', () => {
  it('upserts movie with default WATCHED status', async () => {
    mockMovieUpsert.mockResolvedValueOnce({ id: 'm1' });
    await addMovie({ userId: USER_ID, tmdbId: 550, title: 'Fight Club' });
    const call = mockMovieUpsert.mock.calls[0][0] as { create: { status: string } };
    expect(call.create.status).toBe('WATCHED');
  });
});

describe('updateGameEntry', () => {
  it('calls db.gameEntry.update with id and userId', async () => {
    mockGameUpdate.mockResolvedValueOnce({});
    await updateGameEntry('g1', USER_ID, { status: 'COMPLETED' });
    expect(mockGameUpdate).toHaveBeenCalledWith({
      where: { id: 'g1', userId: USER_ID },
      data: { status: 'COMPLETED' },
    });
  });
});

describe('removeGameEntry', () => {
  it('soft-deletes by setting deletedAt', async () => {
    mockGameUpdate.mockResolvedValueOnce({});
    await removeGameEntry('g1', USER_ID);
    const call = mockGameUpdate.mock.calls[0][0] as { data: { deletedAt: Date } };
    expect(call.data.deletedAt).toBeInstanceOf(Date);
  });
});

describe('removeSeriesEntry', () => {
  it('soft-deletes series entry', async () => {
    mockSeriesUpdate.mockResolvedValueOnce({});
    await removeSeriesEntry('s1', USER_ID);
    const call = mockSeriesUpdate.mock.calls[0][0] as { data: { deletedAt: Date } };
    expect(call.data.deletedAt).toBeInstanceOf(Date);
  });
});

describe('removeMovieEntry', () => {
  it('soft-deletes movie entry', async () => {
    mockMovieUpdate.mockResolvedValueOnce({});
    await removeMovieEntry('m1', USER_ID);
    const call = mockMovieUpdate.mock.calls[0][0] as { data: { deletedAt: Date } };
    expect(call.data.deletedAt).toBeInstanceOf(Date);
  });
});

describe('getGames', () => {
  it('queries non-deleted games for user', async () => {
    mockGameFindMany.mockResolvedValueOnce([]);
    await getGames(USER_ID);
    const call = mockGameFindMany.mock.calls[0][0] as { where: { deletedAt: null } };
    expect(call.where.deletedAt).toBeNull();
  });

  it('filters by status when provided', async () => {
    mockGameFindMany.mockResolvedValueOnce([]);
    await getGames(USER_ID, 'PLAYING');
    const call = mockGameFindMany.mock.calls[0][0] as { where: { status: string } };
    expect(call.where.status).toBe('PLAYING');
  });
});

describe('getSeries', () => {
  it('queries non-deleted series for user', async () => {
    mockSeriesFindMany.mockResolvedValueOnce([]);
    await getSeries(USER_ID);
    const call = mockSeriesFindMany.mock.calls[0][0] as { where: { deletedAt: null } };
    expect(call.where.deletedAt).toBeNull();
  });
});

describe('getMovies', () => {
  it('queries non-deleted movies for user', async () => {
    mockMovieFindMany.mockResolvedValueOnce([]);
    await getMovies(USER_ID);
    const call = mockMovieFindMany.mock.calls[0][0] as { where: { deletedAt: null } };
    expect(call.where.deletedAt).toBeNull();
  });
});

describe('getLibrary', () => {
  it('returns all 3 media types when no filter', async () => {
    mockGameFindMany.mockResolvedValueOnce([{ id: 'g1' }]);
    mockSeriesFindMany.mockResolvedValueOnce([{ id: 's1' }]);
    mockMovieFindMany.mockResolvedValueOnce([{ id: 'm1' }]);

    const result = await getLibrary(USER_ID);
    expect(result.games).toHaveLength(1);
    expect(result.series).toHaveLength(1);
    expect(result.movies).toHaveLength(1);
  });

  it('returns only games when mediaType=game', async () => {
    mockGameFindMany.mockResolvedValueOnce([{ id: 'g1' }]);

    const result = await getLibrary(USER_ID, 'game');
    expect(result.games).toHaveLength(1);
    expect(result.series).toHaveLength(0);
    expect(result.movies).toHaveLength(0);
    expect(mockSeriesFindMany).not.toHaveBeenCalled();
    expect(mockMovieFindMany).not.toHaveBeenCalled();
  });
});
