import { describe, expect, it, vi, beforeEach } from 'vitest';

// vi.mock is hoisted — factory functions cannot reference outer variables.
// Use vi.hoisted() to create refs that survive hoisting.
const { mockTransaction, mockUserFindUnique } = vi.hoisted(() => ({
  mockTransaction: vi.fn(),
  mockUserFindUnique: vi.fn(),
}));

vi.mock('@/auth', () => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

// Prevent next-auth from trying to resolve Edge runtime modules in Node/jsdom
vi.mock('next-auth', () => ({
  default: vi.fn(() => ({ handlers: {}, auth: vi.fn(), signIn: vi.fn(), signOut: vi.fn() })),
  AuthError: class AuthError extends Error {},
}));

vi.mock('@/lib/db', () => ({
  db: {
    user: { findUnique: mockUserFindUnique, create: vi.fn() },
    profile: { create: vi.fn() },
    streak: { create: vi.fn() },
    $transaction: mockTransaction,
  },
}));

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('hashed_password'),
    compare: vi.fn(),
  },
}));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { registerUser, checkUsernameAvailable } from './auth';

describe('registerUser', () => {
  const validInput = {
    username: 'testuser',
    email: 'test@example.com',
    password: 'password1',
    confirmPassword: 'password1',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns success when registration is valid', async () => {
    mockTransaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        user: {
          findUnique: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({ id: 'user-1' }),
        },
        profile: { create: vi.fn().mockResolvedValue({}) },
        streak: { create: vi.fn().mockResolvedValue({}) },
      };
      return fn(tx);
    });

    const result = await registerUser(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.userId).toBe('user-1');
    }
  });

  it('returns EMAIL_TAKEN when email already exists', async () => {
    mockTransaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        user: {
          // Both Promise.all calls resolve: [emailExists, usernameNull]
          findUnique: vi.fn().mockResolvedValue({ id: 'existing' }),
          create: vi.fn(),
        },
        profile: { create: vi.fn() },
        streak: { create: vi.fn() },
      };
      return fn(tx);
    });

    const result = await registerUser(validInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe('EMAIL_TAKEN');
    }
  });

  it('returns USERNAME_TAKEN when username already exists', async () => {
    mockTransaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        user: {
          findUnique: vi
            .fn()
            .mockResolvedValueOnce(null) // email check
            .mockResolvedValueOnce({ id: 'existing' }), // username check
          create: vi.fn(),
        },
        profile: { create: vi.fn() },
        streak: { create: vi.fn() },
      };
      return fn(tx);
    });

    const result = await registerUser(validInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe('USERNAME_TAKEN');
    }
  });

  it('returns error for invalid input (password too short)', async () => {
    const result = await registerUser({
      ...validInput,
      password: 'short',
      confirmPassword: 'short',
    });
    expect(result.success).toBe(false);
  });
});

describe('checkUsernameAvailable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns available: true when username is free', async () => {
    mockUserFindUnique.mockResolvedValue(null);
    const result = await checkUsernameAvailable('newuser');
    expect(result.available).toBe(true);
  });

  it('returns available: false when username is taken', async () => {
    mockUserFindUnique.mockResolvedValue({ id: 'taken' });
    const result = await checkUsernameAvailable('takenuser');
    expect(result.available).toBe(false);
  });

  it('returns available: false for too short username', async () => {
    const result = await checkUsernameAvailable('ab');
    expect(result.available).toBe(false);
  });

  it('returns available: false for username with invalid chars', async () => {
    const result = await checkUsernameAvailable('bad name!');
    expect(result.available).toBe(false);
  });
});
