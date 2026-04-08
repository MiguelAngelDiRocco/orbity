import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockStreakFindUnique, mockStreakCreate, mockStreakUpdate } = vi.hoisted(() => ({
  mockStreakFindUnique: vi.fn(),
  mockStreakCreate: vi.fn(),
  mockStreakUpdate: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  db: {
    streak: {
      findUnique: mockStreakFindUnique,
      create: mockStreakCreate,
      update: mockStreakUpdate,
    },
    // Needed for awardXp called by updateStreak
    $transaction: vi.fn((fn: (tx: unknown) => unknown) =>
      fn({
        xpEvent: { create: vi.fn() },
        profile: { update: vi.fn().mockResolvedValue({ totalXp: 50, level: 1 }) },
      }),
    ),
  },
}));

import { updateStreak } from './streaks';

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

import { afterEach } from 'vitest';

const USER_ID = 'user-1';

describe('updateStreak', () => {
  it('creates streak if none exists', async () => {
    mockStreakFindUnique.mockResolvedValueOnce(null);
    mockStreakCreate.mockResolvedValueOnce({ currentDays: 1, longestDays: 1 });

    const result = await updateStreak(USER_ID);
    expect(mockStreakCreate).toHaveBeenCalledOnce();
    expect(result.currentDays).toBe(1);
    expect(result.streakBonusXp).toBe(0);
  });

  it('does nothing if already active today', async () => {
    const now = new Date('2025-06-15T14:00:00Z');
    vi.setSystemTime(now);

    mockStreakFindUnique.mockResolvedValueOnce({
      currentDays: 5,
      longestDays: 10,
      lastActiveAt: new Date('2025-06-15T08:00:00Z'),
      startedAt: new Date('2025-06-10T08:00:00Z'),
    });

    const result = await updateStreak(USER_ID);
    expect(mockStreakUpdate).not.toHaveBeenCalled();
    expect(result.currentDays).toBe(5);
    expect(result.streakBonusXp).toBe(0);
  });

  it('increments streak if last active was yesterday', async () => {
    const now = new Date('2025-06-15T10:00:00Z');
    vi.setSystemTime(now);

    mockStreakFindUnique.mockResolvedValueOnce({
      currentDays: 5,
      longestDays: 10,
      lastActiveAt: new Date('2025-06-14T20:00:00Z'),
      startedAt: new Date('2025-06-10T08:00:00Z'),
    });

    const result = await updateStreak(USER_ID);
    expect(mockStreakUpdate).toHaveBeenCalledOnce();
    const updateData = mockStreakUpdate.mock.calls[0][0].data;
    expect(updateData.currentDays).toBe(6);
    expect(result.currentDays).toBe(6);
    // Streak > 1, so bonus XP is awarded
    expect(result.streakBonusXp).toBeGreaterThan(0);
  });

  it('resets streak if 2+ days gap', async () => {
    const now = new Date('2025-06-15T10:00:00Z');
    vi.setSystemTime(now);

    mockStreakFindUnique.mockResolvedValueOnce({
      currentDays: 15,
      longestDays: 15,
      lastActiveAt: new Date('2025-06-12T20:00:00Z'),
      startedAt: new Date('2025-05-28T08:00:00Z'),
    });

    const result = await updateStreak(USER_ID);
    const updateData = mockStreakUpdate.mock.calls[0][0].data;
    expect(updateData.currentDays).toBe(1);
    expect(updateData.longestDays).toBe(15); // longest preserved
    expect(result.currentDays).toBe(1);
    expect(result.streakBonusXp).toBe(0); // no bonus for streak=1
  });

  it('updates longestDays when current exceeds it', async () => {
    const now = new Date('2025-06-15T10:00:00Z');
    vi.setSystemTime(now);

    mockStreakFindUnique.mockResolvedValueOnce({
      currentDays: 10,
      longestDays: 10,
      lastActiveAt: new Date('2025-06-14T20:00:00Z'),
      startedAt: new Date('2025-06-04T08:00:00Z'),
    });

    const result = await updateStreak(USER_ID);
    const updateData = mockStreakUpdate.mock.calls[0][0].data;
    expect(updateData.longestDays).toBe(11);
    expect(result.longestDays).toBe(11);
  });
});
