import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
  mockAchievementFindMany,
  mockUserAchievementFindMany,
  mockUserAchievementCreate,
  mockUserAchievementUpdate,
  mockGameEntryCount,
  mockSeriesEntryCount,
  mockMovieEntryCount,
  mockStreakFindUnique,
  mockProfileFindUnique,
} = vi.hoisted(() => ({
  mockAchievementFindMany: vi.fn(),
  mockUserAchievementFindMany: vi.fn(),
  mockUserAchievementCreate: vi.fn(),
  mockUserAchievementUpdate: vi.fn(),
  mockGameEntryCount: vi.fn(),
  mockSeriesEntryCount: vi.fn(),
  mockMovieEntryCount: vi.fn(),
  mockStreakFindUnique: vi.fn(),
  mockProfileFindUnique: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  db: {
    achievement: { findMany: mockAchievementFindMany },
    userAchievement: {
      findMany: mockUserAchievementFindMany,
      create: mockUserAchievementCreate,
      update: mockUserAchievementUpdate,
    },
    gameEntry: { count: mockGameEntryCount },
    seriesEntry: { count: mockSeriesEntryCount },
    movieEntry: { count: mockMovieEntryCount },
    streak: { findUnique: mockStreakFindUnique },
    profile: { findUnique: mockProfileFindUnique },
    $transaction: vi.fn((fn: (tx: unknown) => unknown) =>
      fn({
        xpEvent: { create: vi.fn() },
        profile: { update: vi.fn().mockResolvedValue({ totalXp: 50, level: 1 }) },
      }),
    ),
  },
}));

import { checkAchievements } from './achievements';

const USER_ID = 'user-1';

const ACHIEVEMENT_FIRST_GAME = {
  id: 'ach-1',
  key: 'explorer_first_game',
  nameEs: 'Primer juego',
  nameEn: 'First game',
  descEs: 'Agregá tu primer juego',
  descEn: 'Add your first game',
  icon: 'gamepad-2',
  rarity: 'COMMON',
  category: 'EXPLORER',
  xpBonus: 25,
  threshold: 1,
};

const ACHIEVEMENT_5_GAMES = {
  id: 'ach-2',
  key: 'collector_games_5',
  nameEs: '5 juegos',
  nameEn: '5 games',
  descEs: 'Agregá 5 juegos',
  descEn: 'Add 5 games',
  icon: 'gamepad-2',
  rarity: 'COMMON',
  category: 'COLLECTOR',
  xpBonus: 50,
  threshold: 5,
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUserAchievementFindMany.mockResolvedValue([]);
  mockUserAchievementCreate.mockResolvedValue({});
  mockUserAchievementUpdate.mockResolvedValue({});
});

describe('checkAchievements', () => {
  it('returns empty for unknown triggers', async () => {
    const result = await checkAchievements(USER_ID, ['UNKNOWN_TRIGGER']);
    expect(result).toEqual([]);
  });

  it('unlocks first game achievement when threshold met', async () => {
    mockAchievementFindMany.mockResolvedValueOnce([ACHIEVEMENT_FIRST_GAME, ACHIEVEMENT_5_GAMES]);
    mockGameEntryCount.mockResolvedValueOnce(1);

    const result = await checkAchievements(USER_ID, ['ADD_GAME']);

    expect(result).toHaveLength(1);
    expect(result[0].key).toBe('explorer_first_game');
    expect(result[0].xpBonus).toBe(25);
    expect(mockUserAchievementCreate).toHaveBeenCalled();
  });

  it('unlocks multiple achievements when thresholds met', async () => {
    mockAchievementFindMany.mockResolvedValueOnce([ACHIEVEMENT_FIRST_GAME, ACHIEVEMENT_5_GAMES]);
    mockGameEntryCount.mockResolvedValueOnce(5); // 5 games → both achievements

    const result = await checkAchievements(USER_ID, ['ADD_GAME']);
    expect(result).toHaveLength(2);
  });

  it('skips already unlocked achievements', async () => {
    mockAchievementFindMany.mockResolvedValueOnce([ACHIEVEMENT_FIRST_GAME]);
    mockUserAchievementFindMany.mockResolvedValueOnce([
      { id: 'ua-1', achievementId: 'ach-1', unlockedAt: new Date(), progress: 1 },
    ]);
    mockGameEntryCount.mockResolvedValueOnce(2);

    const result = await checkAchievements(USER_ID, ['ADD_GAME']);
    expect(result).toHaveLength(0);
  });

  it('updates progress without unlocking when threshold not met', async () => {
    mockAchievementFindMany.mockResolvedValueOnce([ACHIEVEMENT_5_GAMES]);
    mockGameEntryCount.mockResolvedValueOnce(3); // only 3, need 5

    const result = await checkAchievements(USER_ID, ['ADD_GAME']);
    expect(result).toHaveLength(0);
    expect(mockUserAchievementCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ progress: 3, unlockedAt: null }),
      }),
    );
  });

  it('handles streak triggers', async () => {
    const streakAch = {
      id: 'ach-s',
      key: 'streak_7',
      nameEs: 'Racha de 7',
      nameEn: '7 day streak',
      xpBonus: 100,
      threshold: 7,
      rarity: 'RARE',
    };
    mockAchievementFindMany.mockResolvedValueOnce([streakAch]);
    mockStreakFindUnique.mockResolvedValueOnce({ currentDays: 7 });

    const result = await checkAchievements(USER_ID, ['STREAK']);
    expect(result).toHaveLength(1);
    expect(result[0].key).toBe('streak_7');
  });

  it('handles multiple triggers in one call', async () => {
    mockAchievementFindMany.mockResolvedValueOnce([ACHIEVEMENT_FIRST_GAME]);
    mockGameEntryCount.mockResolvedValueOnce(1);

    // Also checking collector total
    const result = await checkAchievements(USER_ID, ['ADD_GAME', 'COLLECTOR_TOTAL']);
    // Should at least process ADD_GAME achievements
    expect(result.length).toBeGreaterThanOrEqual(1);
  });
});
