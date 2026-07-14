import "server-only";

import type { RateLimitResult } from "@/lib/rate-limit-core";
import { checkMemoryRateLimit } from "@/lib/rate-limit-core";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

interface RateBucket {
  count: number;
  resetAt: number;
}

const globalRateLimit = globalThis as unknown as {
  campusRateLimits?: Map<string, RateBucket>;
};

const buckets = globalRateLimit.campusRateLimits ?? new Map<string, RateBucket>();
globalRateLimit.campusRateLimits = buckets;

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  if (!hasDatabaseConfig()) {
    return checkMemoryRateLimit(buckets, key, limit, windowMs);
  }

  try {
    const resetAt = new Date(Date.now() + windowMs);
    const rows = await getPrisma().$queryRaw<Array<{ count: number; resetAt: Date }>>`
      INSERT INTO "rate_limit_buckets" ("key", "count", "resetAt", "updatedAt")
      VALUES (${key}, 1, ${resetAt}, NOW())
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "rate_limit_buckets"."resetAt" <= NOW() THEN 1
          ELSE "rate_limit_buckets"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "rate_limit_buckets"."resetAt" <= NOW() THEN EXCLUDED."resetAt"
          ELSE "rate_limit_buckets"."resetAt"
        END,
        "updatedAt" = NOW()
      RETURNING "count", "resetAt"
    `;
    const bucket = rows[0];
    if (!bucket) return checkMemoryRateLimit(buckets, key, limit, windowMs);

    return {
      allowed: bucket.count <= limit,
      retryAfter: bucket.count <= limit
        ? 0
        : Math.max(1, Math.ceil((bucket.resetAt.getTime() - Date.now()) / 1000)),
    };
  } catch (error) {
    console.error("Distributed rate limit failed; using instance fallback", error);
    return checkMemoryRateLimit(buckets, key, limit, windowMs);
  }
}
