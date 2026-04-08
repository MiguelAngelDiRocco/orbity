/**
 * XP Event system — awards XP and updates profile level.
 * All mutations run inside a Prisma transaction.
 */

import { db } from '@/lib/db';
import { levelFromXp } from '@/lib/xp';
import type { XpSource } from '@/generated/prisma/enums';

export type AwardXpResult = {
  xpGained: number;
  totalXp: number;
  newLevel: number;
  leveledUp: boolean;
};

/**
 * Award XP to a user. Creates an XpEvent, updates Profile.totalXp and Profile.level.
 * Returns the XP gained, new total, and whether a level-up occurred.
 */
export async function awardXp(
  userId: string,
  source: XpSource,
  amount: number,
  sourceId?: string,
  metadata?: Record<string, unknown>,
): Promise<AwardXpResult> {
  return db.$transaction(async (tx) => {
    // Create XP event
    await tx.xpEvent.create({
      data: {
        userId,
        amount,
        source,
        sourceId: sourceId ?? null,
        metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : undefined,
      },
    });

    // Update profile
    const profile = await tx.profile.update({
      where: { userId },
      data: { totalXp: { increment: amount } },
    });

    const newLevel = levelFromXp(profile.totalXp);
    const leveledUp = newLevel > profile.level;

    if (leveledUp) {
      await tx.profile.update({
        where: { userId },
        data: { level: newLevel },
      });
    }

    return {
      xpGained: amount,
      totalXp: profile.totalXp,
      newLevel,
      leveledUp,
    };
  });
}
