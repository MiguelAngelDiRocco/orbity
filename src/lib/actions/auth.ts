'use server';

import { signIn, signOut } from '@/auth';
import { db } from '@/lib/db';
import { loginSchema, registerSchema } from '@/lib/validations/auth';
import bcrypt from 'bcryptjs';
import { AuthError } from 'next-auth';
import { createHash, randomBytes } from 'crypto';
import { sendPasswordResetEmail } from '@/lib/email/resend';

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

// ─── Password Reset ──────────────────────────────────────────────────────────

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function requestPasswordReset(email: string): Promise<ActionResult> {
  // Always return success to avoid revealing if email exists
  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return { success: true, data: undefined };

  const token = randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 3600_000); // 1 hour

  await db.passwordResetToken.create({
    data: { userId: user.id, tokenHash, expiresAt },
  });

  const baseUrl = process.env.AUTH_URL ?? 'http://localhost:3000';
  const resetUrl = `${baseUrl}/es/reset-password?token=${token}`;

  await sendPasswordResetEmail(email, resetUrl);

  return { success: true, data: undefined };
}

export async function resetPassword(token: string, newPassword: string): Promise<ActionResult> {
  if (!token || newPassword.length < 8) {
    return { success: false, error: 'INVALID_INPUT' };
  }

  const tokenHash = hashToken(token);
  const record = await db.passwordResetToken.findFirst({
    where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
  });

  if (!record) {
    return { success: false, error: 'INVALID_OR_EXPIRED_TOKEN' };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await db.$transaction([
    db.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);

  return { success: true, data: undefined };
}

// ─── Change Password (authenticated) ────────────────────────────────────────

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<ActionResult> {
  if (newPassword.length < 8) {
    return { success: false, error: 'PASSWORD_TOO_SHORT' };
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user?.passwordHash) {
    return { success: false, error: 'NO_PASSWORD' }; // OAuth-only accounts
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    return { success: false, error: 'WRONG_PASSWORD' };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.user.update({ where: { id: userId }, data: { passwordHash } });

  return { success: true, data: undefined };
}

// ─── Delete Account ──────────────────────────────────────────────────────────

export async function deleteAccount(userId: string): Promise<ActionResult> {
  await db.user.update({ where: { id: userId }, data: { deletedAt: new Date() } });
  await signOut({ redirectTo: '/' });
  return { success: true, data: undefined };
}
