import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createDemoSessionToken,
  isDemoSessionToken,
  readDemoSessionDeadline,
} from "@/lib/demo-session-token";

describe("demo session token", () => {
  it("round-trips a signed hard deadline", () => {
    const expiresAt = new Date(Date.now() + 60_000);
    const token = createDemoSessionToken("test-secret", expiresAt);
    expect(readDemoSessionDeadline(token, "test-secret")).toBe(expiresAt.getTime());
  });

  it("rejects tampered or differently signed tokens", () => {
    const token = createDemoSessionToken(
      "test-secret",
      new Date(Date.now() + 60_000),
    );
    expect(readDemoSessionDeadline(`${token}x`, "test-secret")).toBeNull();
    expect(readDemoSessionDeadline(token, "other-secret")).toBeNull();
  });

  it("does not mistake regular Auth.js tokens for demo tokens", () => {
    expect(isDemoSessionToken("regular-session-token")).toBe(false);
    expect(readDemoSessionDeadline("regular-session-token", "test-secret")).toBeNull();
  });

  it("identifies a tampered demo token so the adapter can reject it", () => {
    const token = createDemoSessionToken(
      "test-secret",
      new Date(Date.now() + 60_000),
    );
    expect(isDemoSessionToken(`${token}x`)).toBe(true);
    expect(readDemoSessionDeadline(`${token}x`, "test-secret")).toBeNull();
  });
});
