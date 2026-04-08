/**
 * XP needed to reach a given level.
 * Formula: 100 * level^1.5 (rounded)
 */
export function xpForLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.5));
}

/**
 * Calculate the current level from total XP.
 * Iterates through levels until the cumulative XP exceeds totalXp.
 */
export function levelFromXp(totalXp: number): number {
  let level = 1;
  let cumulativeXp = 0;

  while (true) {
    const needed = xpForLevel(level);
    if (cumulativeXp + needed > totalXp) {
      return level;
    }
    cumulativeXp += needed;
    level++;
  }
}

/**
 * Get XP progress within the current level.
 * Returns { current, needed, percentage }
 */
export function xpProgress(totalXp: number): {
  level: number;
  current: number;
  needed: number;
  percentage: number;
} {
  let level = 1;
  let cumulativeXp = 0;

  while (true) {
    const needed = xpForLevel(level);
    if (cumulativeXp + needed > totalXp) {
      const current = totalXp - cumulativeXp;
      return {
        level,
        current,
        needed,
        percentage: Math.round((current / needed) * 100),
      };
    }
    cumulativeXp += needed;
    level++;
  }
}

/**
 * Calculate streak bonus percentage.
 * +5% per 7-day streak, capped at +50%.
 */
export function streakBonusPercent(streakDays: number): number {
  const bonus = Math.floor(streakDays / 7) * 5;
  return Math.min(bonus, 50);
}

/**
 * Apply streak bonus to an XP amount.
 */
export function applyStreakBonus(baseXp: number, streakDays: number): number {
  const bonus = streakBonusPercent(streakDays);
  return Math.round(baseXp * (1 + bonus / 100));
}

/** XP values per action type */
export const XP_VALUES = {
  GAME_HOUR: 10,
  GAME_COMPLETED: 40,
  EPISODE_WATCHED: 7,
  SEASON_COMPLETED: 12,
  MOVIE_WATCHED: 12,
  REWATCH: 6,
} as const;
