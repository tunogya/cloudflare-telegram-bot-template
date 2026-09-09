import type { Bot } from "grammy";
import type { BotContext } from "../bot";
import { logActivity } from "../services/db";

/**
 * Registers the /start command.
 */
export function registerStartHandler(bot: Bot<BotContext>): void {
  bot.command("start", async (ctx) => {
    const { db } = ctx.handlerCtx;
    const userId = ctx.from?.id;
    const firstName = ctx.from?.first_name || "User";

    if (userId) {
      try {
        await logActivity(db, userId, "start");
      } catch (err) {
        console.error("Failed to log /start activity:", err);
      }
    }

    await ctx.reply(
      `👋 Welcome, *${firstName}*!\n\n` +
        `This bot is built using Cloudflare Workers, Hono, grammY, Cloudflare Queues, D1, and KV.\n\n` +
        `Type /help to see all available commands.`,
      { parse_mode: "Markdown" }
    );
  });
}
