'use server';

import { db } from '@/lib/db';
import type { GameStatus, SeriesStatus, MovieStatus } from '@/generated/prisma/enums';
import { onLibraryAdd, type GamificationResult } from '@/lib/gamification/on-library-action';

// ─── Add / upsert ─────────────────────────────────────────────────────────────

export type AddGamePayload = {
  userId: string;
  igdbId: number;
  title: string;
  coverUrl?: string | null;
  status?: GameStatus;
};

export type AddSeriesPayload = {
  userId: string;
  tmdbId: number;
  title: string;
  posterUrl?: string | null;
  status?: SeriesStatus;
};

export type AddMoviePayload = {
  userId: string;
  tmdbId: number;
  title: string;
  posterUrl?: string | null;
  status?: MovieStatus;
};

export async function addGame(payload: AddGamePayload) {
  const entry = await db.gameEntry.upsert({
    where: { userId_igdbId: { userId: payload.userId, igdbId: payload.igdbId } },
    create: {
      userId: payload.userId,
      igdbId: payload.igdbId,
      title: payload.title,
      coverUrl: payload.coverUrl ?? null,
      status: payload.status ?? 'BACKLOG',
      deletedAt: null,
    },
    update: {
      title: payload.title,
      coverUrl: payload.coverUrl ?? null,
      status: payload.status ?? 'BACKLOG',
      deletedAt: null,
    },
  });
  const gamification = await runGamification(
    payload.userId,
    'game',
    entry.id,
    payload.title,
    payload.coverUrl,
  );
  return { ...entry, gamification };
}

export async function addSeries(payload: AddSeriesPayload) {
  const entry = await db.seriesEntry.upsert({
    where: {
      userId_tmdbId_isRewatch: { userId: payload.userId, tmdbId: payload.tmdbId, isRewatch: false },
    },
    create: {
      userId: payload.userId,
      tmdbId: payload.tmdbId,
      title: payload.title,
      posterUrl: payload.posterUrl ?? null,
      status: payload.status ?? 'BACKLOG',
      deletedAt: null,
    },
    update: {
      title: payload.title,
      posterUrl: payload.posterUrl ?? null,
      status: payload.status ?? 'BACKLOG',
      deletedAt: null,
    },
  });
  const gamification = await runGamification(
    payload.userId,
    'tv',
    entry.id,
    payload.title,
    payload.posterUrl,
  );
  return { ...entry, gamification };
}

export async function addMovie(payload: AddMoviePayload) {
  const entry = await db.movieEntry.upsert({
    where: {
      userId_tmdbId_isRewatch: { userId: payload.userId, tmdbId: payload.tmdbId, isRewatch: false },
    },
    create: {
      userId: payload.userId,
      tmdbId: payload.tmdbId,
      title: payload.title,
      posterUrl: payload.posterUrl ?? null,
      status: payload.status ?? 'WATCHED',
      deletedAt: null,
    },
    update: {
      title: payload.title,
      posterUrl: payload.posterUrl ?? null,
      status: payload.status ?? 'WATCHED',
      deletedAt: null,
    },
  });
  const gamification = await runGamification(
    payload.userId,
    'movie',
    entry.id,
    payload.title,
    payload.posterUrl,
  );
  return { ...entry, gamification };
}

// ─── Gamification helper ─────────────────────────────────────────────────────

async function runGamification(
  userId: string,
  mediaType: 'game' | 'tv' | 'movie',
  entryId: string,
  title?: string,
  image?: string | null,
): Promise<GamificationResult | null> {
  try {
    return await onLibraryAdd(userId, mediaType, entryId, title, image);
  } catch {
    // Gamification errors should not break the library action
    return null;
  }
}

// ─── Update ───────────────────────────────────────────────────────────────────

export async function updateGameEntry(
  id: string,
  userId: string,
  data: Partial<{ status: GameStatus; rating: number | null; review: string | null }>,
) {
  return db.gameEntry.update({ where: { id, userId }, data });
}

export async function updateSeriesEntry(
  id: string,
  userId: string,
  data: Partial<{ status: SeriesStatus; rating: number | null; review: string | null }>,
) {
  return db.seriesEntry.update({ where: { id, userId }, data });
}

export async function updateMovieEntry(
  id: string,
  userId: string,
  data: Partial<{ status: MovieStatus; rating: number | null; review: string | null }>,
) {
  return db.movieEntry.update({ where: { id, userId }, data });
}

// ─── Soft delete ──────────────────────────────────────────────────────────────

export async function removeGameEntry(id: string, userId: string) {
  return db.gameEntry.update({ where: { id, userId }, data: { deletedAt: new Date() } });
}

export async function removeSeriesEntry(id: string, userId: string) {
  return db.seriesEntry.update({ where: { id, userId }, data: { deletedAt: new Date() } });
}

export async function removeMovieEntry(id: string, userId: string) {
  return db.movieEntry.update({ where: { id, userId }, data: { deletedAt: new Date() } });
}

// ─── Read ─────────────────────────────────────────────────────────────────────

export async function getGames(userId: string, status?: GameStatus) {
  return db.gameEntry.findMany({
    where: { userId, deletedAt: null, ...(status ? { status } : {}) },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getSeries(userId: string, status?: SeriesStatus) {
  return db.seriesEntry.findMany({
    where: { userId, deletedAt: null, ...(status ? { status } : {}) },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getMovies(userId: string, status?: MovieStatus) {
  return db.movieEntry.findMany({
    where: { userId, deletedAt: null, ...(status ? { status } : {}) },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getLibrary(userId: string, mediaType?: 'game' | 'tv' | 'movie') {
  const [games, series, movies] = await Promise.all([
    !mediaType || mediaType === 'game' ? getGames(userId) : Promise.resolve([]),
    !mediaType || mediaType === 'tv' ? getSeries(userId) : Promise.resolve([]),
    !mediaType || mediaType === 'movie' ? getMovies(userId) : Promise.resolve([]),
  ]);
  return { games, series, movies };
}
