/**
 * Achievement engine — checks and unlocks achievements based on user activity.
 *
 * Each trigger maps to one or more achievement keys. When triggered, the system:
 * 1. Counts the relevant metric from DB
 * 2. Updates progress on matching achievements
 * 3. Unlocks achievements whose threshold is met
 * 4. Awards XP bonus for newly unlocked achievements
 */

import { db } from '@/lib/db';
import { awardXp } from './events';

export type AchievementUnlock = {
  key: string;
  nameEs: string;
  nameEn: string;
  xpBonus: number;
  rarity: string;
};

// ─── Triggers and their achievement key prefixes ─────────────────────────────

type TriggerConfig = {
  keys: string[];
  count: (userId: string) => Promise<number>;
};

const TRIGGERS: Record<string, TriggerConfig> = {
  ADD_GAME: {
    keys: ['explorer_first_game', 'collector_games_5', 'collector_games_25', 'collector_games_100'],
    count: (userId) => db.gameEntry.count({ where: { userId, deletedAt: null } }),
  },
  ADD_SERIES: {
    keys: ['explorer_first_series', 'collector_series_5', 'collector_series_25'],
    count: (userId) => db.seriesEntry.count({ where: { userId, deletedAt: null } }),
  },
  ADD_MOVIE: {
    keys: ['explorer_first_movie', 'collector_movies_5', 'collector_movies_25'],
    count: (userId) => db.movieEntry.count({ where: { userId, deletedAt: null } }),
  },
  COMPLETE_GAME: {
    keys: ['completionist_1_game', 'completionist_10_games', 'completionist_50_games'],
    count: (userId) =>
      db.gameEntry.count({ where: { userId, status: 'COMPLETED', deletedAt: null } }),
  },
  COMPLETE_SERIES: {
    keys: ['completionist_1_series'],
    count: (userId) =>
      db.seriesEntry.count({ where: { userId, status: 'COMPLETED', deletedAt: null } }),
  },
  WATCH_MOVIE: {
    keys: ['cinephile_10', 'cinephile_50', 'cinephile_100'],
    count: (userId) =>
      db.movieEntry.count({ where: { userId, status: 'WATCHED', deletedAt: null } }),
  },
  RATE: {
    keys: ['critic_first_rating', 'critic_50_ratings'],
    count: async (userId) => {
      const [games, series, movies] = await Promise.all([
        db.gameEntry.count({ where: { userId, rating: { not: null }, deletedAt: null } }),
        db.seriesEntry.count({ where: { userId, rating: { not: null }, deletedAt: null } }),
        db.movieEntry.count({ where: { userId, rating: { not: null }, deletedAt: null } }),
      ]);
      return games + series + movies;
    },
  },
  REVIEW: {
    keys: ['critic_first_review', 'critic_10_reviews', 'critic_50_reviews'],
    count: async (userId) => {
      const [games, series, movies] = await Promise.all([
        db.gameEntry.count({ where: { userId, review: { not: null }, deletedAt: null } }),
        db.seriesEntry.count({ where: { userId, review: { not: null }, deletedAt: null } }),
        db.movieEntry.count({ where: { userId, review: { not: null }, deletedAt: null } }),
      ]);
      return games + series + movies;
    },
  },
  STREAK: {
    keys: ['streak_3', 'streak_7', 'streak_30', 'streak_90', 'streak_365'],
    count: async (userId) => {
      const streak = await db.streak.findUnique({ where: { userId } });
      return streak?.currentDays ?? 0;
    },
  },
  COLLECTOR_TOTAL: {
    keys: ['collector_total_50', 'collector_total_200'],
    count: async (userId) => {
      const [games, series, movies] = await Promise.all([
        db.gameEntry.count({ where: { userId, deletedAt: null } }),
        db.seriesEntry.count({ where: { userId, deletedAt: null } }),
        db.movieEntry.count({ where: { userId, deletedAt: null } }),
      ]);
      return games + series + movies;
    },
  },
  TRIFECTA: {
    keys: ['explorer_trifecta'],
    count: async (userId) => {
      const [games, series, movies] = await Promise.all([
        db.gameEntry.count({ where: { userId, deletedAt: null } }),
        db.seriesEntry.count({ where: { userId, deletedAt: null } }),
        db.movieEntry.count({ where: { userId, deletedAt: null } }),
      ]);
      // Trifecta: must have at least 1 of each
      return games >= 1 && series >= 1 && movies >= 1 ? 1 : 0;
    },
  },
  LEVEL_UP: {
    keys: ['level_5', 'level_10', 'level_25', 'level_50'],
    count: async (userId) => {
      const profile = await db.profile.findUnique({ where: { userId } });
      return profile?.level ?? 1;
    },
  },
};

/**
 * Check and unlock achievements for a set of triggers.
 * Returns list of newly unlocked achievements.
 */
export async function checkAchievements(
  userId: string,
  triggers: string[],
): Promise<AchievementUnlock[]> {
  const unlocked: AchievementUnlock[] = [];

  // Collect all achievement keys to check
  const keysToCheck: string[] = [];
  const triggerConfigs: TriggerConfig[] = [];

  for (const trigger of triggers) {
    const config = TRIGGERS[trigger];
    if (config) {
      keysToCheck.push(...config.keys);
      triggerConfigs.push(config);
    }
  }

  if (keysToCheck.length === 0) return unlocked;

  // Fetch achievements from DB
  const achievements = await db.achievement.findMany({
    where: { key: { in: keysToCheck } },
  });

  if (achievements.length === 0) return unlocked;

  // Fetch existing user achievements
  const existingUA = await db.userAchievement.findMany({
    where: {
      userId,
      achievementId: { in: achievements.map((a) => a.id) },
    },
  });
  const existingMap = new Map(existingUA.map((ua) => [ua.achievementId, ua]));

  // Evaluate counts per trigger
  const countCache = new Map<string, number>();
  for (const trigger of triggers) {
    const config = TRIGGERS[trigger];
    if (config && !countCache.has(trigger)) {
      countCache.set(trigger, await config.count(userId));
    }
  }

  // Check each achievement
  for (const achievement of achievements) {
    const ua = existingMap.get(achievement.id);
    // Skip already unlocked
    if (ua?.unlockedAt) continue;

    // Find count for this achievement
    let count = 0;
    for (const trigger of triggers) {
      const config = TRIGGERS[trigger];
      if (config?.keys.includes(achievement.key)) {
        count = countCache.get(trigger) ?? 0;
        break;
      }
    }

    // Upsert progress
    if (!ua) {
      await db.userAchievement.create({
        data: {
          userId,
          achievementId: achievement.id,
          progress: count,
          unlockedAt: count >= achievement.threshold ? new Date() : null,
        },
      });
    } else {
      await db.userAchievement.update({
        where: { id: ua.id },
        data: {
          progress: count,
          unlockedAt: count >= achievement.threshold ? new Date() : null,
        },
      });
    }

    // If threshold met, award XP bonus
    if (count >= achievement.threshold) {
      if (achievement.xpBonus > 0) {
        await awardXp(userId, 'ACHIEVEMENT_BONUS', achievement.xpBonus, achievement.id, {
          achievementKey: achievement.key,
        });
      }
      unlocked.push({
        key: achievement.key,
        nameEs: achievement.nameEs,
        nameEn: achievement.nameEn,
        xpBonus: achievement.xpBonus,
        rarity: achievement.rarity,
      });
    }
  }

  return unlocked;
}
