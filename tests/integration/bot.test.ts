import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { createBot } from "../../src/bot";
import { getUserStats } from "../../src/services/db";
import { getCachedCounter } from "../../src/utils/cache";
import { isDuplicate, markProcessed } from "../../src/utils/idempotency";

describe("Bot Command & Service Unit/Integration Tests", () => {
  const handlerCtx = {
    db: env.DB,
    kv: env.KV,
    botToken: "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11",
  };

  function setupMockBot() {
    const bot = createBot(handlerCtx.botToken, handlerCtx);
    const repliedMessages: string[] = [];

    bot.api.config.use((prev, method, payload, signal) => {
      if (method === "getMe") {
        return Promise.resolve({
          ok: true,
          result: {
            id: 123456,
            is_bot: true,
            first_name: "TestBot",
            username: "TestBot",
            can_join_groups: true,
            can_read_all_group_messages: false,
            supports_inline_queries: false,
            can_connect_to_business: false,
            has_main_web_app: false,
          },
        } as any);
      }
      if (method === "sendMessage") {
        const text = (payload as any).text;
        repliedMessages.push(text);
        return Promise.resolve({
          ok: true,
          result: {
            message_id: 100,
            date: Math.floor(Date.now() / 1000),
            chat: { id: (payload as any).chat_id, type: "private" },
            text,
          },
        } as any);
      }
      return prev(method, payload, signal);
    });

    return { bot, repliedMessages };
  }

  it("should process /start update and log activity in D1", async () => {
    const { bot, repliedMessages } = setupMockBot();
    await bot.init();

    const update = {
      update_id: 10001,
      message: {
        message_id: 1,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 555, type: "private" as const },
        from: { id: 555, is_bot: false, first_name: "Alice" },
        text: "/start",
        entities: [{ type: "bot_command" as const, offset: 0, length: 6 }],
      },
    };

    await bot.handleUpdate(update);

    expect(repliedMessages.length).toBeGreaterThan(0);
    expect(repliedMessages[0]).toContain("Welcome, *Alice*!");

    const userStats = await getUserStats(env.DB, 555);
    expect(userStats.totalActions).toBeGreaterThanOrEqual(1);
  });

  it("should process /hello update, increment KV count, and log to D1", async () => {
    const { bot, repliedMessages } = setupMockBot();
    await bot.init();

    const update = {
      update_id: 10002,
      message: {
        message_id: 2,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 555, type: "private" as const },
        from: { id: 555, is_bot: false, first_name: "Alice", username: "alice_dev" },
        text: "/hello",
        entities: [{ type: "bot_command" as const, offset: 0, length: 6 }],
      },
    };

    await bot.handleUpdate(update);

    expect(repliedMessages.length).toBeGreaterThan(0);
    expect(repliedMessages[0]).toContain("Hello, alice_dev!");
    const kvCount = await getCachedCounter(env.KV, "stats:hello_count");
    expect(kvCount).toBeGreaterThanOrEqual(1);
  });

  it("should handle update idempotency check and marking in KV", async () => {
    const updateId = 999888;
    expect(await isDuplicate(env.KV, updateId)).toBe(false);

    await markProcessed(env.KV, updateId);

    expect(await isDuplicate(env.KV, updateId)).toBe(true);
  });
});
