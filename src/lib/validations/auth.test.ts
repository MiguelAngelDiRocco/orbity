import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema, forgotPasswordSchema } from './auth';

describe('loginSchema', () => {
  it('accepts valid credentials', () => {
    const result = loginSchema.safeParse({ email: 'user@example.com', password: 'secret' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid email', () => {
    const result = loginSchema.safeParse({ email: 'not-an-email', password: 'secret' });
    expect(result.success).toBe(false);
  });

  it('rejects empty password', () => {
    const result = loginSchema.safeParse({ email: 'user@example.com', password: '' });
    expect(result.success).toBe(false);
  });
});

describe('registerSchema', () => {
  const valid = {
    username: 'miguel_99',
    email: 'miguel@example.com',
    password: 'password1',
    confirmPassword: 'password1',
  };

  it('accepts valid registration data', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects username shorter than 3 chars', () => {
    expect(registerSchema.safeParse({ ...valid, username: 'ab' }).success).toBe(false);
  });

  it('rejects username longer than 20 chars', () => {
    expect(registerSchema.safeParse({ ...valid, username: 'a'.repeat(21) }).success).toBe(false);
  });

  it('rejects username with invalid chars', () => {
    expect(registerSchema.safeParse({ ...valid, username: 'bad name!' }).success).toBe(false);
  });

  it('rejects password shorter than 8 chars', () => {
    expect(
      registerSchema.safeParse({ ...valid, password: 'abc1', confirmPassword: 'abc1' }).success,
    ).toBe(false);
  });

  it('rejects password without a number', () => {
    expect(
      registerSchema.safeParse({
        ...valid,
        password: 'nohavenum',
        confirmPassword: 'nohavenum',
      }).success,
    ).toBe(false);
  });

  it('rejects mismatched confirmPassword', () => {
    const result = registerSchema.safeParse({
      ...valid,
      confirmPassword: 'different1',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((e) => e.path).flat();
      expect(paths).toContain('confirmPassword');
    }
  });

  it('rejects invalid email', () => {
    expect(registerSchema.safeParse({ ...valid, email: 'bad' }).success).toBe(false);
  });
});

describe('forgotPasswordSchema', () => {
  it('accepts valid email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'user@example.com' }).success).toBe(true);
  });

  it('rejects invalid email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'notanemail' }).success).toBe(false);
  });
});
