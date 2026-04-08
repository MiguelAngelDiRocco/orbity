import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
  mockUserFindUnique,
  mockUserUpdate,
  mockTokenCreate,
  mockTokenFindFirst,
  mockTokenUpdate,
  mockTransaction,
} = vi.hoisted(() => ({
  mockUserFindUnique: vi.fn(),
  mockUserUpdate: vi.fn(),
  mockTokenCreate: vi.fn(),
  mockTokenFindFirst: vi.fn(),
  mockTokenUpdate: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock('@/auth', () => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('next-auth', () => ({
  default: vi.fn(() => ({ handlers: {}, auth: vi.fn(), signIn: vi.fn(), signOut: vi.fn() })),
  AuthError: class AuthError extends Error {},
}));

vi.mock('@/lib/db', () => ({
  db: {
    user: { findUnique: mockUserFindUnique, update: mockUserUpdate },
    passwordResetToken: {
      create: mockTokenCreate,
      findFirst: mockTokenFindFirst,
      update: mockTokenUpdate,
    },
    $transaction: mockTransaction,
  },
}));

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('$hashed$'),
    compare: vi.fn(),
  },
}));

vi.mock('@/lib/email/resend', () => ({
  sendPasswordResetEmail: vi.fn(),
}));

import { requestPasswordReset, resetPassword, changePassword } from './auth';
import bcrypt from 'bcryptjs';

beforeEach(() => {
  vi.clearAllMocks();
  mockTransaction.mockImplementation((arr: unknown[]) => Promise.resolve(arr));
});

describe('requestPasswordReset', () => {
  it('returns success even if user does not exist (no email leak)', async () => {
    mockUserFindUnique.mockResolvedValueOnce(null);
    const result = await requestPasswordReset('nobody@test.com');
    expect(result.success).toBe(true);
    expect(mockTokenCreate).not.toHaveBeenCalled();
  });

  it('creates token and sends email when user exists', async () => {
    mockUserFindUnique.mockResolvedValueOnce({ id: 'u1' });
    mockTokenCreate.mockResolvedValueOnce({});

    const result = await requestPasswordReset('user@test.com');
    expect(result.success).toBe(true);
    expect(mockTokenCreate).toHaveBeenCalledOnce();
  });
});

describe('resetPassword', () => {
  it('rejects invalid input', async () => {
    const result = await resetPassword('', 'short');
    expect(result.success).toBe(false);
    expect(result.success === false && result.error).toBe('INVALID_INPUT');
  });

  it('rejects expired or used token', async () => {
    mockTokenFindFirst.mockResolvedValueOnce(null);
    const result = await resetPassword('valid-token-hex', 'NewPass123');
    expect(result.success).toBe(false);
    expect(result.success === false && result.error).toBe('INVALID_OR_EXPIRED_TOKEN');
  });

  it('updates password and marks token as used', async () => {
    mockTokenFindFirst.mockResolvedValueOnce({
      id: 'tok-1',
      userId: 'u1',
      expiresAt: new Date(Date.now() + 3600_000),
    });

    const result = await resetPassword('valid-token-hex', 'NewPass123');
    expect(result.success).toBe(true);
    expect(mockTransaction).toHaveBeenCalledOnce();
  });
});

describe('changePassword', () => {
  it('rejects if password too short', async () => {
    const result = await changePassword('u1', 'current', 'short');
    expect(result.success).toBe(false);
    expect(result.success === false && result.error).toBe('PASSWORD_TOO_SHORT');
  });

  it('rejects if no password hash (OAuth account)', async () => {
    mockUserFindUnique.mockResolvedValueOnce({ passwordHash: null });
    const result = await changePassword('u1', 'current', 'NewPass123');
    expect(result.success).toBe(false);
    expect(result.success === false && result.error).toBe('NO_PASSWORD');
  });

  it('rejects if current password is wrong', async () => {
    mockUserFindUnique.mockResolvedValueOnce({ passwordHash: '$hash$' });
    vi.mocked(bcrypt.compare).mockResolvedValueOnce(false as never);

    const result = await changePassword('u1', 'wrong', 'NewPass123');
    expect(result.success).toBe(false);
    expect(result.success === false && result.error).toBe('WRONG_PASSWORD');
  });

  it('updates password when current is correct', async () => {
    mockUserFindUnique.mockResolvedValueOnce({ passwordHash: '$hash$' });
    vi.mocked(bcrypt.compare).mockResolvedValueOnce(true as never);
    mockUserUpdate.mockResolvedValueOnce({});

    const result = await changePassword('u1', 'correct', 'NewPass123');
    expect(result.success).toBe(true);
    expect(mockUserUpdate).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { passwordHash: '$hashed$' },
    });
  });
});
