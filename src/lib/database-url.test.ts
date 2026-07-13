import { describe, expect, it } from "vitest";

import { normalizeDatabaseUrl } from "./database-url";

describe("normalizeDatabaseUrl", () => {
  it.each(["prefer", "require", "verify-ca"])(
    "upgrades sslmode=%s without changing other parameters",
    (mode) => {
      const value = `postgresql://user:pass@db.example/app?sslmode=${mode}&channel_binding=require`;

      expect(normalizeDatabaseUrl(value)).toBe(
        "postgresql://user:pass@db.example/app?sslmode=verify-full&channel_binding=require",
      );
    },
  );

  it("leaves an explicit verify-full mode unchanged", () => {
    const value = "postgresql://user:pass@db.example/app?sslmode=verify-full";

    expect(normalizeDatabaseUrl(value)).toBe(value);
  });
});
