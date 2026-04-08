'use server';

import { signIn, signOut } from '@/auth';
import { db } from '@/lib/db';
import { loginSchema, registerSchema } from '@/lib/validations/auth';
import bcrypt from 'bcryptjs';
import { AuthError } from 'next-auth';

type ActionResult<T = void> = { success: true; data: T } | { success: false; error: string };

export async function registerUser(formData: unknown): Promise<ActionResult<{ userId: string }>> {
  const parsed = registerSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { username, email, password } = parsed.data;

  try {
    const result = await db.$transaction(async (tx) => {
      // Check for duplicates before creating
      const [existingEmail, existingUsername] = await Promise.all([
        tx.user.findUnique({ where: { email } }),
        tx.user.findUnique({ where: { username } }),
      ]);

      if (existingEmail) {
        throw new Error('EMAIL_TAKEN');
      }
      if (existingUsername) {
        throw new Error('USERNAME_TAKEN');
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await tx.user.create({
        data: {
          username,
          email,
          passwordHash,
          name: username,
        },
      });

      await tx.profile.create({
        data: {
          userId: user.id,
          totalXp: 0,
          level: 1,
          visibility: 'PUBLIC',
        },
      });

      await tx.streak.create({
        data: {
          userId: user.id,
          currentDays: 0,
          longestDays: 0,
        },
      });

      return user;
    });

    return { success: true, data: { userId: result.id } };
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'EMAIL_TAKEN') {
        return { success: false, error: 'EMAIL_TAKEN' };
      }
      if (err.message === 'USERNAME_TAKEN') {
        return { success: false, error: 'USERNAME_TAKEN' };
      }
    }
    console.error('[registerUser] Unexpected error:', err);
    return { success: false, error: 'UNKNOWN' };
  }
}

export async function loginUser(formData: unknown): Promise<ActionResult<void>> {
  const parsed = loginSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { email, password } = parsed.data;

  try {
    await signIn('credentials', { email, password, redirect: false });
    return { success: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }
    console.error('[loginUser] Unexpected error:', err);
    return { success: false, error: 'UNKNOWN' };
  }
}

export async function logoutUser(): Promise<void> {
  await signOut({ redirectTo: '/' });
}

export async function checkUsernameAvailable(username: string): Promise<{ available: boolean }> {
  if (!username || username.length < 3 || username.length > 20) {
    return { available: false };
  }

  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return { available: false };
  }

  const existing = await db.user.findUnique({
    where: { username },
    select: { id: true },
  });

  return { available: existing === null };
}
