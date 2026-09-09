/**
 * Database service layer for the Telegram Bot Worker template.
 */

export interface ActivityLog {
  id: number;
  user_id: number;
  action: string;
  timestamp: number;
}

export interface UserStats {
  userId: number;
  totalActions: number;
  lastActive: number | null;
}

export interface GlobalStats {
  totalActions: number;
  uniqueUsers: number;
}

/**
 * Log a user action to D1 activity_logs table.
 */
export async function logActivity(
  db: D1Database,
  userId: number,
  action: string
): Promise<void> {
  const ts = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      "INSERT INTO activity_logs (user_id, action, timestamp) VALUES (?, ?, ?)"
    )
    .bind(userId, action, ts)
    .run();
}

/**
 * Get latest activity logs for a specific user.
 */
export async function getLatestLogs(
  db: D1Database,
  userId: number,
  limit: number = 5
): Promise<ActivityLog[]> {
  const { results } = await db
    .prepare(
      "SELECT id, user_id, action, timestamp FROM activity_logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?"
    )
    .bind(userId, limit)
    .all<ActivityLog>();

  return results || [];
}

/**
 * Get activity statistics for a specific user.
 */
export async function getUserStats(
  db: D1Database,
  userId: number
): Promise<UserStats> {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS total_actions, MAX(timestamp) AS last_active FROM activity_logs WHERE user_id = ?"
    )
    .bind(userId)
    .first<{ total_actions: number; last_active: number | null }>();

  return {
    userId,
    totalActions: row?.total_actions ?? 0,
    lastActive: row?.last_active ?? null,
  };
}

/**
 * Get global bot usage statistics across all users.
 */
export async function getGlobalStats(db: D1Database): Promise<GlobalStats> {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS total_actions, COUNT(DISTINCT user_id) AS unique_users FROM activity_logs"
    )
    .first<{ total_actions: number; unique_users: number }>();

  return {
    totalActions: row?.total_actions ?? 0,
    uniqueUsers: row?.unique_users ?? 0,
  };
}
