import { describe, expect, it } from "vitest";

import { getEventSourceHealthState } from "@/lib/event-moderation-types";

const now = new Date("2026-07-21T08:00:00.000Z").getTime();

describe("event source health", () => {
  it("does not call a never-fetched source healthy", () => {
    expect(getEventSourceHealthState({
      status: "ACTIVE",
      lastSuccessAt: null,
      consecutiveFailures: 0,
      fetchIntervalMinutes: 1440,
    }, now)).toBe("UNVERIFIED");
  });

  it("marks recent successful sources healthy", () => {
    expect(getEventSourceHealthState({
      status: "ACTIVE",
      lastSuccessAt: "2026-07-20T08:00:00.000Z",
      consecutiveFailures: 0,
      fetchIntervalMinutes: 1440,
    }, now)).toBe("HEALTHY");
  });

  it("reports failures before freshness", () => {
    expect(getEventSourceHealthState({
      status: "ACTIVE",
      lastSuccessAt: "2026-07-21T07:00:00.000Z",
      consecutiveFailures: 2,
      fetchIntervalMinutes: 1440,
    }, now)).toBe("DEGRADED");
  });
});
