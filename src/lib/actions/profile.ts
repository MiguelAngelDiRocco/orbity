'use server';

import { auth } from '@/auth';
import { db } from '@/lib/db';
import { updateProfileSchema } from '@/lib/validations/profile';
import { revalidatePath } from 'next/cache';

type ActionResult<T = void> = { success: true; data: T } | { success: false; error: string };

export async function updateProfile(formData: unknown): Promise<ActionResult<void>> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'UNAUTHORIZED' };
  }

  const parsed = updateProfileSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { username, bio, avatarUrl, visibility } = parsed.data;

  try {
    if (username && username !== session.user.username) {
      const existing = await db.user.findUnique({
        where: { username },
        select: { id: true },
      });
      if (existing) {
        return { success: false, error: 'USERNAME_TAKEN' };
      }
    }

    await db.$transaction(async (tx) => {
      if (username) {
        await tx.user.update({
          where: { id: session.user.id },
          data: { username, name: username },
        });
      }

      await tx.profile.update({
        where: { userId: session.user.id },
        data: {
          ...(bio !== undefined && { bio }),
          ...(avatarUrl !== undefined && { avatarUrl: avatarUrl || null }),
          ...(visibility && { visibility }),
        },
      });
    });

    revalidatePath('/profile');
    revalidatePath(`/u/${username ?? session.user.username}`);

    return { success: true, data: undefined };
  } catch (err) {
    console.error('[updateProfile] Unexpected error:', err);
    return { success: false, error: 'UNKNOWN' };
  }
}
