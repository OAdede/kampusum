import { describe, expect, it } from "vitest";
import { canRetryDeclinedConnection, connectionPairKey, messagePreview } from "@/lib/social-core";

describe("social core", () => {
  it("creates one stable key for both request directions", () => {
    expect(connectionPairKey("user-b", "user-a")).toBe("user-a:user-b");
    expect(connectionPairKey("user-a", "user-b")).toBe("user-a:user-b");
  });

  it("allows a declined request to be retried after seven days", () => {
    const now = new Date("2026-07-14T12:00:00.000Z");
    expect(canRetryDeclinedConnection(new Date("2026-07-08T12:00:01.000Z"), now)).toBe(false);
    expect(canRetryDeclinedConnection(new Date("2026-07-07T12:00:00.000Z"), now)).toBe(true);
  });

  it("builds safe compact conversation previews", () => {
    expect(messagePreview("  Kampüs   projesi hazır  ")).toBe("Kampüs projesi hazır");
    expect(messagePreview("gizli", true)).toBe("Mesaj silindi");
  });
});
