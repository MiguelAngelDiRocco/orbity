/**
 * Streak management — updates daily streaks based on activity.
 */

import { db } from '@/lib/db';
import { awardXp } from './events';

const DAY_MS = 86_400_000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export type StreakResult = {
  currentDays: number;
  longestDays: number;
  streakBonusXp: number;
};

/**
 * Update the user's streak based on current activity.
 * - Same day → no change
 * - Yesterday → increment streak
 * - 2+ days ago → reset to 1
 *
 * Awards STREAK_BONUS XP if streak > 1.
 */
export async function updateStreak(userId: string): Promise<StreakResult> {
  const streak = await db.streak.findUnique({ where: { userId } });
  if (!streak) {
    // Should not happen (created on registration), but handle gracefully
    const created = await db.streak.create({
      data: { userId, currentDays: 1, longestDays: 1, lastActiveAt: new Date() },
    });
    return { currentDays: created.currentDays, longestDays: created.longestDays, streakBonusXp: 0 };
  }

  const todayStart = startOfDay(new Date());
  const lastActiveStart = startOfDay(streak.lastActiveAt);
  const daysDiff = Math.round((todayStart - lastActiveStart) / DAY_MS);

  // Same day — no change
  if (daysDiff === 0) {
    return { currentDays: streak.currentDays, longestDays: streak.longestDays, streakBonusXp: 0 };
  }

  let newCurrent: number;
  let newStartedAt = streak.startedAt;

  if (daysDiff === 1) {
    // Yesterday — extend streak
    newCurrent = streak.currentDays + 1;
  } else {
    // Streak broken — reset
    newCurrent = 1;
    newStartedAt = new Date();
  }

  const newLongest = Math.max(streak.longestDays, newCurrent);

  await db.streak.update({
    where: { userId },
    data: {
      currentDays: newCurrent,
      longestDays: newLongest,
      lastActiveAt: new Date(),
      startedAt: newStartedAt,
    },
  });

  // Award streak bonus XP if streak > 1
  let streakBonusXp = 0;
  if (newCurrent > 1) {
    const bonusXp = Math.min(newCurrent, 10) * 2; // 2 XP per day, max 20
    streakBonusXp = bonusXp;
    await awardXp(userId, 'STREAK_BONUS', bonusXp, undefined, {
      currentDays: newCurrent,
    });
  }

  return { currentDays: newCurrent, longestDays: newLongest, streakBonusXp };
}
