import { describe, expect, it } from 'vitest';
import { xpForLevel, levelFromXp, xpProgress, streakBonusPercent, applyStreakBonus } from './xp';

describe('xpForLevel', () => {
  it('returns 100 for level 1', () => {
    expect(xpForLevel(1)).toBe(100);
  });

  it('scales exponentially', () => {
    expect(xpForLevel(2)).toBe(283);
    expect(xpForLevel(10)).toBe(3162);
  });
});

describe('levelFromXp', () => {
  it('returns level 1 for 0 XP', () => {
    expect(levelFromXp(0)).toBe(1);
  });

  it('returns level 1 for 99 XP', () => {
    expect(levelFromXp(99)).toBe(1);
  });

  it('returns level 2 for 100 XP', () => {
    expect(levelFromXp(100)).toBe(2);
  });
});

describe('xpProgress', () => {
  it('returns correct progress for 0 XP', () => {
    const progress = xpProgress(0);
    expect(progress.level).toBe(1);
    expect(progress.current).toBe(0);
    expect(progress.needed).toBe(100);
    expect(progress.percentage).toBe(0);
  });

  it('returns correct progress mid-level', () => {
    const progress = xpProgress(50);
    expect(progress.level).toBe(1);
    expect(progress.current).toBe(50);
    expect(progress.percentage).toBe(50);
  });
});

describe('streakBonusPercent', () => {
  it('returns 0 for streaks under 7 days', () => {
    expect(streakBonusPercent(0)).toBe(0);
    expect(streakBonusPercent(6)).toBe(0);
  });

  it('returns 5% for 7-day streak', () => {
    expect(streakBonusPercent(7)).toBe(5);
  });

  it('caps at 50%', () => {
    expect(streakBonusPercent(100)).toBe(50);
    expect(streakBonusPercent(365)).toBe(50);
  });
});

describe('applyStreakBonus', () => {
  it('applies no bonus for short streaks', () => {
    expect(applyStreakBonus(100, 3)).toBe(100);
  });

  it('applies 5% bonus for 7-day streak', () => {
    expect(applyStreakBonus(100, 7)).toBe(105);
  });
});
