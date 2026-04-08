/**
 * Gamification hook — runs after a library action (add/update).
 * Separate from library.ts to keep concerns clean and tests independent.
 */

import { awardXp, type AwardXpResult } from './events';
import { updateStreak, type StreakResult } from './streaks';
import { checkAchievements, type AchievementUnlock } from './achievements';
import { logActivity } from '@/lib/actions/feed';
import type { XpSource } from '@/generated/prisma/enums';

export type GamificationResult = {
  xp: AwardXpResult | null;
  streak: StreakResult;
  achievements: AchievementUnlock[];
};

const SOURCE_MAP: Record<string, XpSource> = {
  game: 'GAME_COMPLETED',
  tv: 'EPISODE_WATCHED',
  movie: 'MOVIE_WATCHED',
};

const XP_MAP: Record<string, number> = {
  game: 10,
  tv: 10,
  movie: 12,
};

const TRIGGER_MAP: Record<string, string[]> = {
  game: ['ADD_GAME', 'COLLECTOR_TOTAL', 'TRIFECTA'],
  tv: ['ADD_SERIES', 'COLLECTOR_TOTAL', 'TRIFECTA'],
  movie: ['ADD_MOVIE', 'COLLECTOR_TOTAL', 'TRIFECTA', 'WATCH_MOVIE'],
};

/**
 * Run gamification side-effects after adding media to library.
 * Safe to call — catches errors so the main action isn't affected.
 */
const ACTIVITY_TYPE_MAP: Record<string, 'GAME_STARTED' | 'MOVIE_WATCHED' | 'EPISODE_WATCHED'> = {
  game: 'GAME_STARTED',
  tv: 'EPISODE_WATCHED',
  movie: 'MOVIE_WATCHED',
};

export async function onLibraryAdd(
  userId: string,
  mediaType: 'game' | 'tv' | 'movie',
  entryId: string,
  title?: string,
  image?: string | null,
): Promise<GamificationResult> {
  const source = SOURCE_MAP[mediaType];
  const xpAmount = XP_MAP[mediaType];
  const triggers = TRIGGER_MAP[mediaType];

  // 1. Award XP for the add
  const xp = await awardXp(userId, source, xpAmount, entryId);

  // 2. Update streak
  const streak = await updateStreak(userId);

  // 3. Check achievements
  const achievements = await checkAchievements(userId, triggers);

  // 4. If leveled up, check level achievements
  if (xp.leveledUp) {
    const levelAch = await checkAchievements(userId, ['LEVEL_UP']);
    achievements.push(...levelAch);
  }

  // 5. If streak changed, check streak achievements
  if (streak.currentDays > 1) {
    const streakAch = await checkAchievements(userId, ['STREAK']);
    achievements.push(...streakAch);
  }

  // 6. Log activity for the feed
  await logActivity(userId, ACTIVITY_TYPE_MAP[mediaType], {
    mediaType,
    mediaTitle: title,
    mediaImage: image,
    xpGained: xp.xpGained,
  });

  // Log achievement unlocks
  for (const ach of achievements) {
    await logActivity(userId, 'ACHIEVEMENT_UNLOCKED', {
      xpGained: ach.xpBonus,
      metadata: { achievementKey: ach.key, achievementName: ach.nameEs },
    });
  }

  // Log level up
  if (xp.leveledUp) {
    await logActivity(userId, 'LEVEL_UP', {
      metadata: { newLevel: xp.newLevel },
    });
  }

  return { xp, streak, achievements };
}
