import { describe, expect, it } from "vitest";

import { isE2ETestAuthEnabled, validateE2ETestHeaders } from "@/lib/e2e-test-auth-core";

const safeEnvironment = {
  E2E_TEST_AUTH: "true",
  E2E_TEST_SECRET: "a".repeat(48),
  E2E_TEST_SCHEMA: "pilot_20260716_abcd1234",
  DATABASE_URL: "postgresql://user:pass@example.test/db?schema=pilot_20260716_abcd1234",
  NODE_ENV: "development",
};

describe("local-only E2E test authentication", () => {
  it("accepts only numbered pilot identities with the exact secret", () => {
    expect(validateE2ETestHeaders("pilot-user-01", "a".repeat(48), safeEnvironment)).toBe("pilot-user-01");
    expect(validateE2ETestHeaders("pilot-user-20", "a".repeat(48), safeEnvironment)).toBe("pilot-user-20");
    expect(validateE2ETestHeaders("real-user-id", "a".repeat(48), safeEnvironment)).toBeNull();
    expect(validateE2ETestHeaders("pilot-user-01", "wrong", safeEnvironment)).toBeNull();
  });

  it("cannot be enabled in production or against the public schema", () => {
    expect(isE2ETestAuthEnabled(safeEnvironment)).toBe(true);
    expect(isE2ETestAuthEnabled({ ...safeEnvironment, NODE_ENV: "production" })).toBe(false);
    expect(isE2ETestAuthEnabled({ ...safeEnvironment, VERCEL_ENV: "production" })).toBe(false);
    expect(isE2ETestAuthEnabled({ ...safeEnvironment, E2E_TEST_SCHEMA: "public" })).toBe(false);
    expect(
      isE2ETestAuthEnabled({
        ...safeEnvironment,
        DATABASE_URL: "postgresql://user:pass@example.test/db?schema=public",
      }),
    ).toBe(false);
  });
});
