import { describe, expect, it } from "vitest";
import { normalizePostgresConnectionString, postgresSchemaFromConnectionString } from "@/lib/database-url";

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

describe("postgresSchemaFromConnectionString", () => {
  it("returns a valid explicitly selected schema", () => {
    expect(postgresSchemaFromConnectionString("postgresql://user:pass@example.com/db?schema=pilot_12345678")).toBe(
      "pilot_12345678",
    );
  });

  it("rejects invalid schema names", () => {
    expect(postgresSchemaFromConnectionString("postgresql://user:pass@example.com/db?schema=public%3Bdrop-table")).toBeUndefined();
  });
});
