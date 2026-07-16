import { timingSafeEqual } from "node:crypto";

const pilotUserIdPattern = /^pilot-user-(?:0[1-9]|1[0-9]|20)$/;
const pilotSchemaPattern = /^pilot_[a-z0-9_]{8,63}$/;

type TestEnvironment = Record<string, string | undefined>;

function safeSecretEqual(supplied: string, expected: string): boolean {
  const suppliedBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  return suppliedBytes.length === expectedBytes.length && timingSafeEqual(suppliedBytes, expectedBytes);
}

export function isE2ETestAuthEnabled(env: TestEnvironment = process.env): boolean {
  if (env.E2E_TEST_AUTH !== "true") return false;
  if (env.NODE_ENV === "production" || env.VERCEL_ENV === "production") return false;

  const secret = env.E2E_TEST_SECRET ?? "";
  const expectedSchema = env.E2E_TEST_SCHEMA ?? "";
  const connectionString = env.DATABASE_URL ?? "";
  if (secret.length < 32 || !pilotSchemaPattern.test(expectedSchema)) return false;

  try {
    const url = new URL(connectionString);
    return (
      ["postgres:", "postgresql:"].includes(url.protocol) &&
      url.searchParams.get("schema") === expectedSchema
    );
  } catch {
    return false;
  }
}

export function validateE2ETestHeaders(
  userId: string | null,
  suppliedSecret: string | null,
  env: TestEnvironment = process.env,
): string | null {
  if (!isE2ETestAuthEnabled(env)) return null;
  if (!userId || !pilotUserIdPattern.test(userId) || !suppliedSecret) return null;
  return safeSecretEqual(suppliedSecret, env.E2E_TEST_SECRET ?? "") ? userId : null;
}
