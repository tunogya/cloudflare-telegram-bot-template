import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("Webhook API Integration Tests", () => {
  it("GET / should return 200 OK and health status", async () => {
    const res = await SELF.fetch("http://local.test/");
    expect(res.status).toBe(200);
    const body = await res.json<{ status: string; bot: string }>();
    expect(body.status).toBe("ok");
    expect(body.bot).toBe("cloudflare-tg-bot-template");
  });

  it("POST /webhook without secret token should return 401 Unauthorized", async () => {
    const res = await SELF.fetch("http://local.test/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ update_id: 12345 }),
    });
    expect(res.status).toBe(401);
  });

  it("POST /webhook with secret token should accept update and enqueue", async () => {
    const res = await SELF.fetch("http://local.test/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Telegram-Bot-Api-Secret-Token": "test-secret-token",
      },
      body: JSON.stringify({
        update_id: 999001,
        message: {
          message_id: 1,
          date: Math.floor(Date.now() / 1000),
          chat: { id: 12345, type: "private" },
          from: { id: 12345, is_bot: false, first_name: "Alice" },
          text: "/start",
        },
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json<{ ok: boolean }>();
    expect(body.ok).toBe(true);
  });
});
