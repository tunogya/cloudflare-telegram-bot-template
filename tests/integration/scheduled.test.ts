import worker from "../../src/index";
import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("Scheduled Event (Cron) Tests", () => {
  it("should execute scheduled event without error", async () => {
    const event = {
      cron: "0 0 * * *",
      scheduledTime: Date.now(),
      noRetry: () => {},
    };

    const ctx = {
      waitUntil: () => {},
      passThroughOnException: () => {},
      props: {},
    };

    await expect(worker.scheduled(event as any, env as any, ctx as any)).resolves.toBeUndefined();
  });
});
