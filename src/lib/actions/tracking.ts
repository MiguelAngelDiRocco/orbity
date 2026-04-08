'use server';

import { db } from '@/lib/db';
import { awardXp, type AwardXpResult } from '@/lib/gamification/events';
import { checkAchievements, type AchievementUnlock } from '@/lib/gamification/achievements';
import { logActivity } from './feed';
import type { GameStatus, SeriesStatus, MovieStatus } from '@/generated/prisma/enums';

export type TrackingResult = {
  xp: AwardXpResult | null;
  achievements: AchievementUnlock[];
};

// ─── Game tracking ───────────────────────────────────────────────────────────

export async function updateGameProgress(
  entryId: string,
  userId: string,
  data: {
    status?: GameStatus;
    totalMinutes?: number;
    rating?: number | null;
    review?: string | null;
    completedAt?: Date | null;
  },
): Promise<TrackingResult> {
  const prev = await db.gameEntry.findUnique({ where: { id: entryId, userId } });
  if (!prev) throw new Error('Game entry not found');

  await db.gameEntry.update({ where: { id: entryId, userId }, data });

  let xp: AwardXpResult | null = null;
  const achievements: AchievementUnlock[] = [];

  // Completion XP
  if (data.status === 'COMPLETED' && prev.status !== 'COMPLETED') {
    xp = await awardXp(userId, 'GAME_COMPLETED', 40, entryId);
    achievements.push(...(await checkAchievements(userId, ['COMPLETE_GAME'])));
    await logActivity(userId, 'GAME_COMPLETED', {
      mediaType: 'game',
      mediaTitle: prev.title,
      mediaImage: prev.coverUrl,
      xpGained: 40,
    });
  }

  // Rating XP (first time only)
  if (data.rating != null && prev.rating == null) {
    const rateXp = await awardXp(userId, 'GAME_COMPLETED', 5, entryId, { action: 'rate' });
    if (!xp) xp = rateXp;
    achievements.push(...(await checkAchievements(userId, ['RATE'])));
  }

  // Review XP (first time only)
  if (data.review && !prev.review) {
    const reviewXp = await awardXp(userId, 'GAME_COMPLETED', 15, entryId, { action: 'review' });
    if (!xp) xp = reviewXp;
    achievements.push(...(await checkAchievements(userId, ['REVIEW'])));
  }

  return { xp, achievements };
}

// ─── Series tracking ────────────────────────────────────────────────────────

export async function markEpisodeWatched(
  seriesEntryId: string,
  userId: string,
  seasonNumber: number,
  episodeNumber: number,
): Promise<TrackingResult> {
  // Verify ownership
  const entry = await db.seriesEntry.findUnique({ where: { id: seriesEntryId, userId } });
  if (!entry) throw new Error('Series entry not found');

  // Upsert episode
  await db.episodeWatched.upsert({
    where: {
      seriesEntryId_seasonNumber_episodeNumber: {
        seriesEntryId,
        seasonNumber,
        episodeNumber,
      },
    },
    create: { seriesEntryId, seasonNumber, episodeNumber },
    update: { watchedAt: new Date() },
  });

  // Award episode XP
  const xp = await awardXp(userId, 'EPISODE_WATCHED', 7, seriesEntryId, {
    season: seasonNumber,
    episode: episodeNumber,
  });

  // Update series status to WATCHING if still in BACKLOG
  if (entry.status === 'BACKLOG') {
    await db.seriesEntry.update({
      where: { id: seriesEntryId },
      data: { status: 'WATCHING' },
    });
  }

  const achievements = await checkAchievements(userId, ['ADD_SERIES', 'COLLECTOR_TOTAL']);

  await logActivity(userId, 'EPISODE_WATCHED', {
    mediaType: 'tv',
    mediaTitle: `${entry.title} S${seasonNumber}E${episodeNumber}`,
    mediaImage: entry.posterUrl,
    xpGained: 7,
  });

  return { xp, achievements };
}

export async function unmarkEpisodeWatched(
  seriesEntryId: string,
  userId: string,
  seasonNumber: number,
  episodeNumber: number,
) {
  const entry = await db.seriesEntry.findUnique({ where: { id: seriesEntryId, userId } });
  if (!entry) throw new Error('Series entry not found');

  await db.episodeWatched.deleteMany({
    where: { seriesEntryId, seasonNumber, episodeNumber },
  });
}

export async function completeSeriesEntry(
  seriesEntryId: string,
  userId: string,
): Promise<TrackingResult> {
  const entry = await db.seriesEntry.findUnique({ where: { id: seriesEntryId, userId } });
  if (!entry) throw new Error('Series entry not found');

  if (entry.status !== 'COMPLETED') {
    await db.seriesEntry.update({
      where: { id: seriesEntryId },
      data: { status: 'COMPLETED' },
    });
  }

  const xp = await awardXp(userId, 'SEASON_COMPLETED', 12, seriesEntryId);
  const achievements = await checkAchievements(userId, ['COMPLETE_SERIES']);

  await logActivity(userId, 'SEASON_COMPLETED', {
    mediaType: 'tv',
    mediaTitle: entry.title,
    mediaImage: entry.posterUrl,
    xpGained: 12,
  });

  return { xp, achievements };
}

export async function updateSeriesProgress(
  entryId: string,
  userId: string,
  data: {
    status?: SeriesStatus;
    rating?: number | null;
    review?: string | null;
  },
): Promise<TrackingResult> {
  const prev = await db.seriesEntry.findUnique({ where: { id: entryId, userId } });
  if (!prev) throw new Error('Series entry not found');

  await db.seriesEntry.update({ where: { id: entryId, userId }, data });

  let xp: AwardXpResult | null = null;
  const achievements: AchievementUnlock[] = [];

  if (data.rating != null && prev.rating == null) {
    xp = await awardXp(userId, 'EPISODE_WATCHED', 5, entryId, { action: 'rate' });
    achievements.push(...(await checkAchievements(userId, ['RATE'])));
  }

  if (data.review && !prev.review) {
    const reviewXp = await awardXp(userId, 'EPISODE_WATCHED', 15, entryId, { action: 'review' });
    if (!xp) xp = reviewXp;
    achievements.push(...(await checkAchievements(userId, ['REVIEW'])));
  }

  return { xp, achievements };
}

// ─── Movie tracking ─────────────────────────────────────────────────────────

export async function updateMovieProgress(
  entryId: string,
  userId: string,
  data: {
    status?: MovieStatus;
    rating?: number | null;
    review?: string | null;
    watchedAt?: Date;
  },
): Promise<TrackingResult> {
  const prev = await db.movieEntry.findUnique({ where: { id: entryId, userId } });
  if (!prev) throw new Error('Movie entry not found');

  await db.movieEntry.update({ where: { id: entryId, userId }, data });

  let xp: AwardXpResult | null = null;
  const achievements: AchievementUnlock[] = [];

  // Watched XP (status change to WATCHED)
  if (data.status === 'WATCHED' && prev.status !== 'WATCHED') {
    xp = await awardXp(userId, 'MOVIE_WATCHED', 12, entryId);
    achievements.push(...(await checkAchievements(userId, ['WATCH_MOVIE'])));
    await logActivity(userId, 'MOVIE_WATCHED', {
      mediaType: 'movie',
      mediaTitle: prev.title,
      mediaImage: prev.posterUrl,
      xpGained: 12,
    });
  }

  if (data.rating != null && prev.rating == null) {
    const rateXp = await awardXp(userId, 'MOVIE_WATCHED', 5, entryId, { action: 'rate' });
    if (!xp) xp = rateXp;
    achievements.push(...(await checkAchievements(userId, ['RATE'])));
  }

  if (data.review && !prev.review) {
    const reviewXp = await awardXp(userId, 'MOVIE_WATCHED', 15, entryId, { action: 'review' });
    if (!xp) xp = reviewXp;
    achievements.push(...(await checkAchievements(userId, ['REVIEW'])));
  }

  return { xp, achievements };
}

// ─── Helpers ────────────────────────────────────────────────────────────────

export async function getEpisodesWatched(seriesEntryId: string) {
  return db.episodeWatched.findMany({
    where: { seriesEntryId },
    select: { seasonNumber: true, episodeNumber: true },
  });
}

export async function getGameEntry(entryId: string, userId: string) {
  return db.gameEntry.findUnique({ where: { id: entryId, userId, deletedAt: null } });
}

export async function getSeriesEntry(entryId: string, userId: string) {
  return db.seriesEntry.findUnique({
    where: { id: entryId, userId, deletedAt: null },
    include: { episodes: { select: { seasonNumber: true, episodeNumber: true } } },
  });
}

export async function getMovieEntry(entryId: string, userId: string) {
  return db.movieEntry.findUnique({ where: { id: entryId, userId, deletedAt: null } });
}
