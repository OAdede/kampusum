import "server-only";

import { createHash } from "node:crypto";

// Stable, non-reversible key for throttling unauthenticated endpoints. The raw
// address is never stored or logged; only this truncated digest reaches the
// rate-limit table. Behind Vercel both headers are set by the platform edge, so
// a client-supplied value cannot widen the bucket beyond its own request.
export function requestFingerprint(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = request.headers.get("x-real-ip")?.trim() || forwardedFor || "unknown";
  return createHash("sha256").update(address).digest("hex").slice(0, 32);
}
