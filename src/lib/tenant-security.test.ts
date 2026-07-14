import { describe, expect, it } from "vitest";
import { isCampusFileKeyAllowed } from "@/lib/tenant-security";

describe("campus file isolation", () => {
  it("allows files inside the authenticated campus prefix", () => {
    expect(isCampusFileKeyAllowed("ankara-123", ["ankara-123", "user-1", "file.pdf"])).toBe(true);
  });

  it("rejects a different campus even when the rest of the key is valid", () => {
    expect(isCampusFileKeyAllowed("ankara-123", ["izmir-456", "user-1", "file.pdf"])).toBe(false);
  });

  it("rejects traversal and incomplete keys", () => {
    expect(isCampusFileKeyAllowed("ankara-123", ["ankara-123", "..", "file.pdf"])).toBe(false);
    expect(isCampusFileKeyAllowed("ankara-123", ["ankara-123", "file.pdf"])).toBe(false);
  });
});
