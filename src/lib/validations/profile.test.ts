import { describe, expect, it } from 'vitest';
import { updateProfileSchema } from './profile';

describe('updateProfileSchema', () => {
  it('accepts all optional fields undefined', () => {
    expect(updateProfileSchema.safeParse({}).success).toBe(true);
  });

  it('accepts valid full input', () => {
    expect(
      updateProfileSchema.safeParse({
        username: 'miguel_99',
        bio: 'Hello world',
        avatarUrl: 'https://example.com/avatar.png',
        visibility: 'PUBLIC',
      }).success,
    ).toBe(true);
  });

  it('rejects bio longer than 200 chars', () => {
    expect(updateProfileSchema.safeParse({ bio: 'a'.repeat(201) }).success).toBe(false);
  });

  it('rejects invalid visibility', () => {
    expect(updateProfileSchema.safeParse({ visibility: 'INVALID' }).success).toBe(false);
  });

  it('accepts all visibility values', () => {
    for (const v of ['PUBLIC', 'FRIENDS_ONLY', 'PRIVATE'] as const) {
      expect(updateProfileSchema.safeParse({ visibility: v }).success).toBe(true);
    }
  });

  it('rejects invalid avatarUrl', () => {
    expect(updateProfileSchema.safeParse({ avatarUrl: 'not-a-url' }).success).toBe(false);
  });

  it('accepts empty string for avatarUrl (clear avatar)', () => {
    expect(updateProfileSchema.safeParse({ avatarUrl: '' }).success).toBe(true);
  });

  it('rejects username with spaces', () => {
    expect(updateProfileSchema.safeParse({ username: 'bad name' }).success).toBe(false);
  });
});
