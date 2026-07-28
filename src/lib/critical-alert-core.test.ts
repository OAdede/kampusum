import { describe, expect, it } from "vitest";
import {
  createCriticalAlertBody,
  normalizeCriticalAlertWebhookUrl,
} from "@/lib/critical-alert-core";

describe("critical alert configuration", () => {
  it("accepts only credential-free HTTPS webhook URLs", () => {
    expect(normalizeCriticalAlertWebhookUrl(undefined)).toBeNull();
    expect(normalizeCriticalAlertWebhookUrl("http://alerts.example.test/hook")).toBeNull();
    expect(normalizeCriticalAlertWebhookUrl("https://user:secret@alerts.example.test/hook")).toBeNull();
    expect(normalizeCriticalAlertWebhookUrl("not-a-url")).toBeNull();
    expect(normalizeCriticalAlertWebhookUrl(" https://alerts.example.test/hook ")).toBe(
      "https://alerts.example.test/hook",
    );
  });

  it("builds a useful alert without including a raw error message", () => {
    const body = createCriticalAlertBody({
      event: "cron.fetch_events.failed",
      timestamp: "2026-07-28T09:00:00.000Z",
      environment: "production",
      error: { name: "DatabaseError", code: "P1001" },
    });

    expect(body.content).toContain("cron.fetch_events.failed");
    expect(body.text).toBe(body.content);
    expect(body.error).toEqual({ name: "DatabaseError", code: "P1001" });
    expect(JSON.stringify(body)).not.toContain("DATABASE_URL");
  });
});
