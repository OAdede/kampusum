import { describe, expect, it } from "vitest";

import {
  runProductionPilot,
  type PilotRequestResult,
} from "../../scripts/pilot-production";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { eventFingerprint } from "@/lib/event-ingestion-core";
import { checkMemoryRateLimit } from "@/lib/rate-limit-core";
import { connectionPairKey } from "@/lib/social-core";
import { isCampusFileKeyAllowed } from "@/lib/tenant-security";

const securityHeaders = {
  "content-security-policy": "default-src 'self'",
  "content-type": "text/html; charset=utf-8",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
};

function pilotFetch(failingPath?: string) {
  return async (input: string | URL | Request): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    if (url.pathname === failingPath) {
      return Response.json(
        { status: "unavailable" },
        { status: 503, headers: { "cache-control": "no-store" } },
      );
    }
    if (url.pathname === "/api/health") {
      return Response.json(
        { status: "ok" },
        { status: 200, headers: { "cache-control": "no-store" } },
      );
    }
    if (url.pathname === "/api/cron/fetch-events") {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "cache-control": "no-store" } },
      );
    }
    if (url.pathname === "/api/admin/events/review") {
      return Response.json(
        { error: "Yönetici yetkisi gerekli." },
        { status: 403, headers: { "cache-control": "no-store" } },
      );
    }
    if (url.pathname.startsWith("/api/")) {
      return Response.json(
        { error: "Kampüs profilini tamamlaman gerekli." },
        { status: 403, headers: { "cache-control": "no-store" } },
      );
    }

    return new Response(
      `<html><body>Kampüsüm${" içerik".repeat(100)}</body></html>`,
      { status: 200, headers: securityHeaders },
    );
  };
}

type VirtualUser = {
  id: string;
  universityId: string;
  universitySlug: string;
};

function createVirtualUsers(): VirtualUser[] {
  return Array.from({ length: 20 }, (_, index) => {
    const campus = Math.floor(index / 5) + 1;
    return {
      id: `user-${index + 1}`,
      universityId: `university-${campus}`,
      universitySlug: `campus-${campus}`,
    };
  });
}

describe("20 kullanıcılı production pilotu", () => {
  it("100 canlı sınır isteğini beklenen sözleşmelerle tamamlar", async () => {
    const report = await runProductionPilot(
      new URL("https://kampusum-ecru.vercel.app"),
      20,
      pilotFetch(),
    );

    expect(report.virtualUsers).toBe(20);
    expect(report.totalRequests).toBe(100);
    expect(report.failedRequests).toBe(0);
    expect(report.statusCounts).toEqual({ "200": 60, "401": 10, "403": 30 });
  });

  it("ilk bozulan canlı sınırı kullanıcı ve senaryosuyla görünür kılar", async () => {
    const report = await runProductionPilot(
      new URL("https://kampusum-ecru.vercel.app"),
      4,
      pilotFetch("/api/health"),
    );
    const failures = report.results.filter(
      (result): result is PilotRequestResult => !result.passed,
    );

    expect(failures).toHaveLength(4);
    expect(failures[0]).toMatchObject({
      userId: "pilot-01",
      scenario: "Veritabanı sağlık hattı",
      status: 503,
    });
  });
});

describe("20 kullanıcı / 4 kampüs birleşik kural simülasyonu", () => {
  const users = createVirtualUsers();

  it("yerel ve global içerik kapsamını her kampüs için doğru kurar", () => {
    for (const user of users) {
      expect(visibleContentScopeWhere(user.universityId)).toEqual({
        OR: [
          { scope: "LOCAL", universityId: user.universityId },
          { scope: "GLOBAL", universityId: null },
        ],
      });
    }
  });

  it("kampüs dosyalarını diğer üç kampüsten ayırır", () => {
    for (const user of users) {
      expect(
        isCampusFileKeyAllowed(user.universitySlug, [
          user.universitySlug,
          user.id,
          "note.pdf",
        ]),
      ).toBe(true);

      const otherCampus = user.universitySlug === "campus-4" ? "campus-1" : "campus-4";
      expect(
        isCampusFileKeyAllowed(user.universitySlug, [
          otherCampus,
          user.id,
          "note.pdf",
        ]),
      ).toBe(false);
    }
  });

  it("bağlantı anahtarlarını yön bağımsız ve çakışmasız üretir", () => {
    const pairs = users.map((user, index) => {
      const peer = users[(index + 1) % users.length];
      expect(connectionPairKey(user.id, peer.id)).toBe(
        connectionPairKey(peer.id, user.id),
      );
      return connectionPairKey(user.id, peer.id);
    });

    expect(new Set(pairs).size).toBe(20);
  });

  it("hız limitini kullanıcılar arasında paylaşmaz", () => {
    const buckets = new Map();
    for (const user of users) {
      expect(checkMemoryRateLimit(buckets, `${user.id}:posts`, 2, 60_000, 1_000).allowed).toBe(true);
      expect(checkMemoryRateLimit(buckets, `${user.id}:posts`, 2, 60_000, 1_001).allowed).toBe(true);
      expect(checkMemoryRateLimit(buckets, `${user.id}:posts`, 2, 60_000, 1_002).allowed).toBe(false);
    }
  });

  it("aynı etkinliği aynı kampüste tekilleştirip kampüsler arasında ayırır", () => {
    const event = {
      title: "Kariyer Günleri",
      location: "Merkez Kampüs",
      startsAt: new Date("2030-03-15T09:00:00.000Z"),
    };
    const fingerprints = users.map((user) =>
      eventFingerprint(user.universityId, event),
    );

    expect(new Set(fingerprints).size).toBe(4);
    expect(fingerprints[0]).toBe(fingerprints[4]);
    expect(fingerprints[4]).not.toBe(fingerprints[5]);
  });
});
