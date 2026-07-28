import { describe, expect, it } from "vitest";

import { checkMemoryRateLimit, unavailableRateLimitResult } from "@/lib/rate-limit-core";

describe("checkMemoryRateLimit", () => {
  it("allows requests through the configured limit", () => {
    const buckets = new Map();

    expect(checkMemoryRateLimit(buckets, "user:posts", 2, 60_000, 1_000)).toEqual({
      allowed: true,
      retryAfter: 0,
    });
    expect(checkMemoryRateLimit(buckets, "user:posts", 2, 60_000, 1_001).allowed).toBe(true);
  });

  it("blocks excess requests and returns a retry delay", () => {
    const buckets = new Map();
    checkMemoryRateLimit(buckets, "user:uploads", 1, 10_000, 5_000);

    expect(checkMemoryRateLimit(buckets, "user:uploads", 1, 10_000, 6_000)).toEqual({
      allowed: false,
      retryAfter: 9,
    });
  });

  it("starts a fresh bucket after the window expires", () => {
    const buckets = new Map();
    checkMemoryRateLimit(buckets, "user:reports", 1, 1_000, 10_000);

    expect(checkMemoryRateLimit(buckets, "user:reports", 1, 1_000, 11_000)).toEqual({
      allowed: true,
      retryAfter: 0,
    });
  });
});

describe("unavailableRateLimitResult", () => {
  it("fails closed with a bounded retry delay", () => {
    expect(unavailableRateLimitResult()).toEqual({
      allowed: false,
      retryAfter: 30,
      unavailable: true,
    });
    expect(unavailableRateLimitResult(0).retryAfter).toBe(1);
  });
});
