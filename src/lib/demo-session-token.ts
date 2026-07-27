import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_PREFIX = "demo-v1";
const BASE36_PATTERN = /^[0-9a-z]+$/;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

function signature(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function isDemoSessionToken(token: string): boolean {
  return token.startsWith(`${TOKEN_PREFIX}.`);
}

export function createDemoSessionToken(secret: string, expiresAt: Date): string {
  if (!secret) throw new Error("AUTH_SECRET is required for demo sessions.");
  const deadline = expiresAt.getTime();
  if (!Number.isSafeInteger(deadline) || deadline <= Date.now()) {
    throw new Error("Demo session expiry must be in the future.");
  }

  const nonce = randomBytes(32).toString("base64url");
  const payload = `${TOKEN_PREFIX}.${deadline.toString(36)}.${nonce}`;
  return `${payload}.${signature(payload, secret).toString("base64url")}`;
}

export function readDemoSessionDeadline(
  token: string,
  secret: string | undefined,
): number | null {
  if (!secret) return null;
  const [prefix, encodedDeadline, nonce, encodedSignature, extra] = token.split(".");
  if (
    prefix !== TOKEN_PREFIX ||
    extra !== undefined ||
    !encodedDeadline ||
    !nonce ||
    !encodedSignature ||
    !BASE36_PATTERN.test(encodedDeadline) ||
    !BASE64URL_PATTERN.test(nonce) ||
    !BASE64URL_PATTERN.test(encodedSignature)
  ) {
    return null;
  }

  const deadline = Number.parseInt(encodedDeadline, 36);
  if (!Number.isSafeInteger(deadline) || deadline <= 0) return null;

  const payload = `${prefix}.${encodedDeadline}.${nonce}`;
  const expected = signature(payload, secret);
  const actual = Buffer.from(encodedSignature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }
  return deadline;
}
