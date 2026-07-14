import { describe, expect, it } from "vitest";
import { normalizeBaseUrl, runSmokeChecks } from "../../scripts/smoke-production";

const securityHeaders = {
  "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
  "content-type": "text/html; charset=utf-8",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
};

function createFetch(healthStatus: "ok" | "unavailable" = "ok") {
  return async (input: string | URL | Request): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : input.toString());

    if (url.pathname === "/") {
      return new Response(`<html><body>Kampüsüm${" içerik".repeat(100)}</body></html>`, {
        status: 200,
        headers: securityHeaders,
      });
    }
    if (url.pathname === "/api/health") {
      return Response.json(
        { status: healthStatus },
        { status: healthStatus === "ok" ? 200 : 503, headers: { "cache-control": "no-store" } },
      );
    }
    if (url.pathname === "/api/cron/fetch-events") {
      return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "cache-control": "no-store" } });
    }
    if (url.pathname === "/api/admin/events/review") {
      return Response.json({ error: "Yönetici yetkisi gerekli." }, { status: 403, headers: { "cache-control": "no-store" } });
    }

    return new Response(null, { status: 404 });
  };
}

describe("production smoke test", () => {
  it("normalizes a production hostname and rejects unsafe URLs", () => {
    expect(normalizeBaseUrl("kampusum-ecru.vercel.app").origin).toBe("https://kampusum-ecru.vercel.app");
    expect(() => normalizeBaseUrl("http://example.com")).toThrow(/HTTPS/);
    expect(() => normalizeBaseUrl("https://example.com/dashboard")).toThrow(/kök adresini/);
  });

  it("passes every read-only production boundary when contracts are healthy", async () => {
    const results = await runSmokeChecks(new URL("https://kampusum-ecru.vercel.app"), createFetch());
    expect(results).toHaveLength(4);
    expect(results.every((result) => result.passed)).toBe(true);
  });

  it("reports the database boundary as failed without hiding other results", async () => {
    const results = await runSmokeChecks(
      new URL("https://kampusum-ecru.vercel.app"),
      createFetch("unavailable"),
    );
    expect(results.find((result) => result.name === "Veritabanı sağlık kontrolü")?.passed).toBe(false);
    expect(results.filter((result) => result.passed)).toHaveLength(3);
  });
});
