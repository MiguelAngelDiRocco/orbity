/** Simple in-memory rate limiter — 20 requests / minute per user. */

type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

export function checkRateLimit(userId: string, maxPerMin = 20): { allowed: boolean } {
  const now = Date.now();
  const entry = store.get(userId);

  if (!entry || entry.resetAt <= now) {
    store.set(userId, { count: 1, resetAt: now + 60_000 });
    return { allowed: true };
  }

  if (entry.count >= maxPerMin) {
    return { allowed: false };
  }

  entry.count++;
  return { allowed: true };
}
