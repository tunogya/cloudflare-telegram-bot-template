import type { Bot } from "grammy";
import type { BotContext } from "../bot";
import { getGlobalStats, getUserStats, logActivity } from "../services/db";
import { getCachedCounter } from "../utils/cache";

/**
 * Registers the /stats command.
 */
export function registerStatsHandler(bot: Bot<BotContext>): void {
  bot.command("stats", async (ctx) => {
    const { db, kv } = ctx.handlerCtx;
    const userId = ctx.from?.id;

    if (userId) {
      try {
        await logActivity(db, userId, "stats");
      } catch (err) {
        console.error("Failed to log /stats activity:", err);
      }
    }

    const helloCount = await getCachedCounter(kv, "stats:hello_count");
    const globalStats = await getGlobalStats(db);
    const userStats = userId ? await getUserStats(db, userId) : null;

    const userLine = userStats
      ? `👤 *Your Actions:* ${userStats.totalActions}`
      : `👤 *Your Actions:* N/A`;

    await ctx.reply(
      `📊 *Bot Usage Statistics*\n\n` +
        `🌐 *Total Actions:* ${globalStats.totalActions}\n` +
        `👥 *Unique Users:* ${globalStats.uniqueUsers}\n` +
        `👋 *Total /hello Count:* ${helloCount}\n` +
        `${userLine}`,
      { parse_mode: "Markdown" }
    );
  });
}
