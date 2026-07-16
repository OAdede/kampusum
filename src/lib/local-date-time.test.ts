import { describe, expect, it } from "vitest";

import { localDateTimeParts, localDateTimeToIso } from "@/lib/local-date-time";

describe("local date-time form helpers", () => {
  it("round-trips a local date and time without losing the instant", () => {
    const original = "2027-01-01T12:00:00.000Z";
    const parts = localDateTimeParts(original);
    expect(localDateTimeToIso(parts.date, parts.time)).toBe(original);
  });

  it("rejects incomplete browser date or time values", () => {
    expect(localDateTimeToIso("2027-01-01", "")).toBeNull();
    expect(localDateTimeToIso("", "12:00")).toBeNull();
  });
});
