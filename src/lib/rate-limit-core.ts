export interface RateLimitResult {
  allowed: boolean;
  retryAfter: number;
  unavailable?: boolean;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

export function checkMemoryRateLimit(
  buckets: Map<string, RateBucket>,
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfter: 0 };
}

export function unavailableRateLimitResult(retryAfter = 30): RateLimitResult {
  return {
    allowed: false,
    retryAfter: Math.max(1, Math.ceil(retryAfter)),
    unavailable: true,
  };
}
