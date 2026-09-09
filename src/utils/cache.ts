/**
 * KV-based caching layer for Telegram Bot Worker template.
 *
 * Provides fast key-value cache helpers for hot counters and user activity stats,
 * reducing repeated D1 query load.
 */

import { getUserStats, type UserStats } from "../services/db";

const DEFAULT_TTL_SECONDS = 300; // 5 minutes

/**
 * Retrieve a counter value from KV, or fallback to default 0.
 */
export async function getCachedCounter(
  kv: KVNamespace,
  key: string
): Promise<number> {
  const cached = await kv.get(key);
  return cached ? parseInt(cached, 10) : 0;
}

/**
 * Increment a KV-cached counter atomically or sequentially and return the updated count.
 */
export async function incrementCachedCounter(
  kv: KVNamespace,
  key: string,
  ttlSeconds: number = DEFAULT_TTL_SECONDS
): Promise<number> {
  const current = await getCachedCounter(kv, key);
  const updated = current + 1;
  await kv.put(key, updated.toString(), { expirationTtl: ttlSeconds });
  return updated;
}

/**
 * Get cached user stats from KV, falling back to D1 database on cache miss.
 */
export async function getCachedUserStats(
  kv: KVNamespace,
  db: D1Database,
  userId: number
): Promise<UserStats> {
  const cacheKey = `user_stats:${userId}`;
  const cached = await kv.get<UserStats>(cacheKey, "json");
  if (cached) {
    return cached;
  }

  const stats = await getUserStats(db, userId);
  await kv.put(cacheKey, JSON.stringify(stats), {
    expirationTtl: DEFAULT_TTL_SECONDS,
  });
  return stats;
}

/**
 * Invalidate user stats cache in KV when user performs a new action.
 */
export async function invalidateUserCache(
  kv: KVNamespace,
  userId: number
): Promise<void> {
  await kv.delete(`user_stats:${userId}`);
}
