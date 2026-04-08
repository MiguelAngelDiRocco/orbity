import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockXpEventCreate, mockProfileUpdate } = vi.hoisted(() => ({
  mockXpEventCreate: vi.fn(),
  mockProfileUpdate: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  db: {
    $transaction: vi.fn((fn: (tx: unknown) => unknown) =>
      fn({
        xpEvent: { create: mockXpEventCreate },
        profile: { update: mockProfileUpdate },
      }),
    ),
  },
}));

import { awardXp } from './events';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('awardXp', () => {
  it('creates an XP event and updates profile', async () => {
    mockProfileUpdate.mockResolvedValueOnce({ totalXp: 50, level: 1 });

    const result = await awardXp('user-1', 'GAME_COMPLETED', 40, 'entry-1');

    expect(mockXpEventCreate).toHaveBeenCalledOnce();
    expect(mockProfileUpdate).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      data: { totalXp: { increment: 40 } },
    });
    expect(result.xpGained).toBe(40);
    expect(result.totalXp).toBe(50);
    expect(result.leveledUp).toBe(false);
  });

  it('detects level-up and updates profile.level', async () => {
    // totalXp = 100 → level 2 (xpForLevel(1) = 100)
    mockProfileUpdate
      .mockResolvedValueOnce({ totalXp: 100, level: 1 })
      .mockResolvedValueOnce({ totalXp: 100, level: 2 });

    const result = await awardXp('user-1', 'MOVIE_WATCHED', 12);

    // Second update for level
    expect(mockProfileUpdate).toHaveBeenCalledTimes(2);
    expect(result.leveledUp).toBe(true);
    expect(result.newLevel).toBe(2);
  });

  it('does not level up when level stays the same', async () => {
    mockProfileUpdate.mockResolvedValueOnce({ totalXp: 50, level: 1 });

    const result = await awardXp('user-1', 'EPISODE_WATCHED', 7);
    expect(result.leveledUp).toBe(false);
    expect(mockProfileUpdate).toHaveBeenCalledOnce();
  });
});
