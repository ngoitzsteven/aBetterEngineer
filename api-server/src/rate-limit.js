// Counts failures per key (like "ip|email") in a time window, and blocks the key after too many.
// In memory: fine for one server process. Several servers would share the counts in a store like Redis.

export function createRateLimiter({ limit = 5, windowMs = 15 * 60 * 1000, now = () => Date.now() } = {}) {
  const failures = new Map(); // key -> { count, resetAt }

  function current(key) {
    const entry = failures.get(key);
    if (entry && entry.resetAt <= now()) {
      failures.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    /** Seconds until this key may try again, or 0 if it may try now. */
    retryAfter(key) {
      const entry = current(key);
      return entry && entry.count >= limit ? Math.ceil((entry.resetAt - now()) / 1000) : 0;
    },
    /** Records one failure. */
    fail(key) {
      const entry = current(key) ?? { count: 0, resetAt: now() + windowMs };
      entry.count += 1;
      failures.set(key, entry);
    },
    /** Forgets the key's failures (after a success). */
    reset(key) {
      failures.delete(key);
    },
  };
}
