import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
  mockGameFindUnique,
  mockGameUpdate,
  mockSeriesFindUnique,
  mockSeriesUpdate,
  mockMovieFindUnique,
  mockMovieUpdate,
  mockEpisodeUpsert,
  mockEpisodeDeleteMany,
  mockEpisodeFindMany,
} = vi.hoisted(() => ({
  mockGameFindUnique: vi.fn(),
  mockGameUpdate: vi.fn(),
  mockSeriesFindUnique: vi.fn(),
  mockSeriesUpdate: vi.fn(),
  mockMovieFindUnique: vi.fn(),
  mockMovieUpdate: vi.fn(),
  mockEpisodeUpsert: vi.fn(),
  mockEpisodeDeleteMany: vi.fn(),
  mockEpisodeFindMany: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  db: {
    gameEntry: { findUnique: mockGameFindUnique, update: mockGameUpdate },
    seriesEntry: { findUnique: mockSeriesFindUnique, update: mockSeriesUpdate },
    movieEntry: { findUnique: mockMovieFindUnique, update: mockMovieUpdate },
    episodeWatched: {
      upsert: mockEpisodeUpsert,
      deleteMany: mockEpisodeDeleteMany,
      findMany: mockEpisodeFindMany,
    },
  },
}));

vi.mock('@/lib/gamification/events', () => ({
  awardXp: vi.fn().mockResolvedValue({ xpGained: 10, totalXp: 100, newLevel: 2, leveledUp: false }),
}));

vi.mock('@/lib/gamification/achievements', () => ({
  checkAchievements: vi.fn().mockResolvedValue([]),
}));

vi.mock('./feed', () => ({
  logActivity: vi.fn().mockResolvedValue({}),
}));

import { updateGameProgress, markEpisodeWatched, updateMovieProgress } from './tracking';
import { awardXp } from '@/lib/gamification/events';
import { checkAchievements } from '@/lib/gamification/achievements';

const USER_ID = 'user-1';
const ENTRY_ID = 'entry-1';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('updateGameProgress', () => {
  const GAME = {
    id: ENTRY_ID,
    userId: USER_ID,
    status: 'PLAYING',
    rating: null,
    review: null,
    title: 'Witcher',
    coverUrl: null,
  };

  it('updates game without gamification if no status change', async () => {
    mockGameFindUnique.mockResolvedValueOnce(GAME);
    mockGameUpdate.mockResolvedValueOnce({});

    const result = await updateGameProgress(ENTRY_ID, USER_ID, { totalMinutes: 120 });

    expect(mockGameUpdate).toHaveBeenCalledOnce();
    expect(result.xp).toBeNull();
    expect(result.achievements).toEqual([]);
  });

  it('awards 40 XP when status changes to COMPLETED', async () => {
    mockGameFindUnique.mockResolvedValueOnce(GAME);
    mockGameUpdate.mockResolvedValueOnce({});

    const result = await updateGameProgress(ENTRY_ID, USER_ID, { status: 'COMPLETED' });

    expect(awardXp).toHaveBeenCalledWith(USER_ID, 'GAME_COMPLETED', 40, ENTRY_ID);
    expect(checkAchievements).toHaveBeenCalledWith(USER_ID, ['COMPLETE_GAME']);
    expect(result.xp).not.toBeNull();
  });

  it('does not award completion XP if already COMPLETED', async () => {
    mockGameFindUnique.mockResolvedValueOnce({ ...GAME, status: 'COMPLETED' });
    mockGameUpdate.mockResolvedValueOnce({});

    const result = await updateGameProgress(ENTRY_ID, USER_ID, { status: 'COMPLETED' });

    expect(awardXp).not.toHaveBeenCalled();
    expect(result.xp).toBeNull();
  });

  it('awards 5 XP for first rating', async () => {
    mockGameFindUnique.mockResolvedValueOnce(GAME);
    mockGameUpdate.mockResolvedValueOnce({});

    await updateGameProgress(ENTRY_ID, USER_ID, { rating: 8 });

    expect(awardXp).toHaveBeenCalledWith(USER_ID, 'GAME_COMPLETED', 5, ENTRY_ID, {
      action: 'rate',
    });
  });

  it('does not award XP for rating update', async () => {
    mockGameFindUnique.mockResolvedValueOnce({ ...GAME, rating: 7 });
    mockGameUpdate.mockResolvedValueOnce({});

    await updateGameProgress(ENTRY_ID, USER_ID, { rating: 8 });

    expect(awardXp).not.toHaveBeenCalled();
  });

  it('awards 15 XP for first review', async () => {
    mockGameFindUnique.mockResolvedValueOnce(GAME);
    mockGameUpdate.mockResolvedValueOnce({});

    await updateGameProgress(ENTRY_ID, USER_ID, { review: 'Great game' });

    expect(awardXp).toHaveBeenCalledWith(USER_ID, 'GAME_COMPLETED', 15, ENTRY_ID, {
      action: 'review',
    });
  });

  it('throws if entry not found', async () => {
    mockGameFindUnique.mockResolvedValueOnce(null);
    await expect(updateGameProgress(ENTRY_ID, USER_ID, {})).rejects.toThrow('not found');
  });
});

describe('markEpisodeWatched', () => {
  const SERIES = {
    id: ENTRY_ID,
    userId: USER_ID,
    status: 'WATCHING',
    title: 'Breaking Bad',
    posterUrl: null,
  };

  it('upserts episode and awards 7 XP', async () => {
    mockSeriesFindUnique.mockResolvedValueOnce(SERIES);
    mockEpisodeUpsert.mockResolvedValueOnce({});

    const result = await markEpisodeWatched(ENTRY_ID, USER_ID, 1, 1);

    expect(mockEpisodeUpsert).toHaveBeenCalledOnce();
    expect(awardXp).toHaveBeenCalledWith(USER_ID, 'EPISODE_WATCHED', 7, ENTRY_ID, {
      season: 1,
      episode: 1,
    });
    expect(result.xp).not.toBeNull();
  });

  it('auto-changes status from BACKLOG to WATCHING', async () => {
    mockSeriesFindUnique.mockResolvedValueOnce({ ...SERIES, status: 'BACKLOG' });
    mockEpisodeUpsert.mockResolvedValueOnce({});
    mockSeriesUpdate.mockResolvedValueOnce({});

    await markEpisodeWatched(ENTRY_ID, USER_ID, 1, 1);

    expect(mockSeriesUpdate).toHaveBeenCalledWith({
      where: { id: ENTRY_ID },
      data: { status: 'WATCHING' },
    });
  });

  it('does not change status if already WATCHING', async () => {
    mockSeriesFindUnique.mockResolvedValueOnce(SERIES);
    mockEpisodeUpsert.mockResolvedValueOnce({});

    await markEpisodeWatched(ENTRY_ID, USER_ID, 1, 1);

    expect(mockSeriesUpdate).not.toHaveBeenCalled();
  });
});

describe('updateMovieProgress', () => {
  const MOVIE = {
    id: ENTRY_ID,
    userId: USER_ID,
    status: 'WANT_TO_WATCH',
    rating: null,
    review: null,
    title: 'Inception',
    posterUrl: null,
  };

  it('awards 12 XP when status changes to WATCHED', async () => {
    mockMovieFindUnique.mockResolvedValueOnce(MOVIE);
    mockMovieUpdate.mockResolvedValueOnce({});

    const result = await updateMovieProgress(ENTRY_ID, USER_ID, { status: 'WATCHED' });

    expect(awardXp).toHaveBeenCalledWith(USER_ID, 'MOVIE_WATCHED', 12, ENTRY_ID);
    expect(result.xp).not.toBeNull();
  });

  it('does not award XP if already WATCHED', async () => {
    mockMovieFindUnique.mockResolvedValueOnce({ ...MOVIE, status: 'WATCHED' });
    mockMovieUpdate.mockResolvedValueOnce({});

    await updateMovieProgress(ENTRY_ID, USER_ID, { status: 'WATCHED' });

    expect(awardXp).not.toHaveBeenCalled();
  });

  it('awards rating and review XP on first submission', async () => {
    mockMovieFindUnique.mockResolvedValueOnce(MOVIE);
    mockMovieUpdate.mockResolvedValueOnce({});

    await updateMovieProgress(ENTRY_ID, USER_ID, { rating: 9, review: 'Amazing' });

    // 2 calls: rate + review
    expect(awardXp).toHaveBeenCalledTimes(2);
  });
});
