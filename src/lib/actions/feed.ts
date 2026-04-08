'use server';

import { db } from '@/lib/db';
import type { ActivityType } from '@/generated/prisma/enums';

// ─── Log activity ────────────────────────────────────────────────────────────

export async function logActivity(
  userId: string,
  type: ActivityType,
  data: {
    mediaType?: string | null;
    mediaTitle?: string | null;
    mediaImage?: string | null;
    xpGained?: number;
    metadata?: Record<string, unknown>;
  } = {},
) {
  return db.activity.create({
    data: {
      userId,
      type,
      mediaType: data.mediaType ?? null,
      mediaTitle: data.mediaTitle ?? null,
      mediaImage: data.mediaImage ?? null,
      xpGained: data.xpGained ?? 0,
      metadata: data.metadata ? JSON.parse(JSON.stringify(data.metadata)) : undefined,
    },
  });
}

// ─── Get feed ────────────────────────────────────────────────────────────────

type FeedItem = {
  id: string;
  userId: string;
  type: string;
  mediaType: string | null;
  mediaTitle: string | null;
  mediaImage: string | null;
  xpGained: number;
  metadata: unknown;
  createdAt: Date;
  user: {
    username: string | null;
    name: string | null;
    image: string | null;
  };
};

/**
 * Get activity feed for a user — includes their own activity + friends' activity.
 * Uses cursor-based pagination.
 */
export async function getFeed(
  userId: string,
  limit = 20,
  cursor?: string,
): Promise<{ items: FeedItem[]; nextCursor: string | null }> {
  // Get friend IDs
  const friendships = await db.friendship.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    select: { userAId: true, userBId: true },
  });

  const friendIds = friendships.map((f) => (f.userAId === userId ? f.userBId : f.userAId));
  const userIds = [userId, ...friendIds];

  const items = await db.activity.findMany({
    where: {
      userId: { in: userIds },
      ...(cursor
        ? {
            createdAt: {
              lt:
                (await db.activity.findUnique({ where: { id: cursor } }))?.createdAt ?? new Date(),
            },
          }
        : {}),
    },
    include: {
      user: { select: { username: true, name: true, image: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  });

  const hasMore = items.length > limit;
  const feedItems = hasMore ? items.slice(0, limit) : items;
  const nextCursor = hasMore ? feedItems[feedItems.length - 1].id : null;

  return { items: feedItems, nextCursor };
}
