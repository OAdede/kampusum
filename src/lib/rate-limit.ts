import "server-only";

import type { RateLimitResult } from "@/lib/rate-limit-core";
import { checkMemoryRateLimit, unavailableRateLimitResult } from "@/lib/rate-limit-core";
import { logServerEvent } from "@/lib/observability";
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

interface RateLimitOptions {
  failureMode?: "memory" | "deny";
  unavailableRetryAfter?: number;
}

// Every distinct `${subject}:${action}` key inserts a row that is only ever
// updated afterwards, so the table grows monotonically with the user base. The
// nightly job drops buckets whose window closed long ago; an expired row carries
// no state (the SQL above resets count/resetAt on the next hit either way).
export async function cleanupExpiredRateLimitBuckets(
  olderThanMs = 24 * 60 * 60_000,
): Promise<number> {
  if (!hasDatabaseConfig()) return 0;
  const { count } = await getPrisma().rateLimitBucket.deleteMany({
    where: { resetAt: { lt: new Date(Date.now() - olderThanMs) } },
  });
  return count;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const fallback = () => options.failureMode === "deny"
    ? unavailableRateLimitResult(options.unavailableRetryAfter)
    : checkMemoryRateLimit(buckets, key, limit, windowMs);

  if (!hasDatabaseConfig()) {
    if (options.failureMode === "deny") {
      logServerEvent("error", "rate_limit.distributed_unavailable", {
        reason: "database_not_configured",
        failureMode: options.failureMode,
      });
    }
    return fallback();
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
    if (!bucket) {
      logServerEvent("error", "rate_limit.distributed_empty_result", {
        failureMode: options.failureMode ?? "memory",
      });
      return fallback();
    }

    return {
      allowed: bucket.count <= limit,
      retryAfter: bucket.count <= limit
        ? 0
        : Math.max(1, Math.ceil((bucket.resetAt.getTime() - Date.now()) / 1000)),
    };
  } catch (error) {
    logServerEvent(
      options.failureMode === "deny" ? "error" : "warn",
      "rate_limit.distributed_failed",
      { failureMode: options.failureMode ?? "memory" },
      error,
    );
    return fallback();
  }
}
