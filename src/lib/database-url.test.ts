import { describe, expect, it } from "vitest";
import { normalizePostgresConnectionString } from "@/lib/database-url";

describe("normalizePostgresConnectionString", () => {
  it("uses explicit certificate and hostname verification", () => {
    const normalized = normalizePostgresConnectionString("postgresql://user:pass@example.com/db?sslmode=require");
    expect(new URL(normalized).searchParams.get("sslmode")).toBe("verify-full");
  });

  it("leaves an explicit verify-full mode unchanged", () => {
    const value = "postgresql://user:pass@example.com/db?sslmode=verify-full";
    expect(normalizePostgresConnectionString(value)).toBe(value);
  });
});
