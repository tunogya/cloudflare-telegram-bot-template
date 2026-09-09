import { Bot, Context as GrammyContext } from "grammy";
import type { HandlerContext } from "./env";
import { registerHelloHandler } from "./handlers/hello";
import { registerStartHandler } from "./handlers/start";
import { registerStatsHandler } from "./handlers/stats";

export type BotContext = GrammyContext & {
  handlerCtx: HandlerContext;
};

/**
 * Creates and configures a grammY Bot instance.
 *
 * `handlerCtx` provides thread-safe access to Cloudflare environment bindings
 * (D1, KV) for each request/update without global mutable state.
 */
export function createBot(
  token: string,
  handlerCtx: HandlerContext
): Bot<BotContext> {
  const bot = new Bot<BotContext>(token);

  // Attach handler context to grammY context
  bot.use(async (ctx, next) => {
    ctx.handlerCtx = handlerCtx;
    await next();
  });

  // Global middleware (example: force reply in group chats)
  bot.use(async (ctx, next) => {
    if (ctx.chat?.type !== "private" && ctx.message?.message_id) {
      const prevReply = ctx.reply.bind(ctx);
      ctx.reply = (text: string, other?: any, ...args: any[]) => {
        if (other?.reply_parameters || other?.reply_to_message_id) {
          return prevReply(text, other, ...args);
        }
        return prevReply(
          text,
          {
            reply_parameters: { message_id: ctx.message!.message_id },
            ...other,
          },
          ...args
        );
      };
    }
    await next();
  });

  // Register command handlers
  registerStartHandler(bot);
  registerHelloHandler(bot);
  registerStatsHandler(bot);

  // Help command
  bot.command("help", async (ctx) => {
    await ctx.reply(
      "🚀 *Cloudflare Telegram Bot*\n\n" +
        "Available commands:\n" +
        "/start - Get started with the bot\n" +
        "/hello - Demo D1 & KV interaction\n" +
        "/stats - View bot usage statistics\n" +
        "/help - Show this message",
      { parse_mode: "Markdown" }
    );
  });

  // Global error handler
  bot.catch(async (err) => {
    console.error("Bot handler error:", err.error);
    try {
      await err.ctx.reply("⚠️ Something went wrong while processing your request.");
    } catch {
      // Ignore reply failure
    }
  });

  return bot;
}
