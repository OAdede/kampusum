import { describe, expect, it } from "vitest";
import {
  hasAdminAccess,
  hasModeratorAccess,
  isTrustedMutationRequest,
} from "@/lib/access-control-core";

describe("access control", () => {
  it("separates student, moderator and administrator privileges", () => {
    expect(hasModeratorAccess("STUDENT")).toBe(false);
    expect(hasModeratorAccess("MODERATOR")).toBe(true);
    expect(hasModeratorAccess("ADMIN")).toBe(true);
    expect(hasAdminAccess("MODERATOR")).toBe(false);
    expect(hasAdminAccess("ADMIN")).toBe(true);
  });

  it("accepts same-origin mutations", () => {
    const request = new Request("https://kampusum.example/api/moderation/reports", {
      method: "PATCH",
      headers: {
        Origin: "https://kampusum.example",
        "Sec-Fetch-Site": "same-origin",
      },
    });

    expect(isTrustedMutationRequest(request)).toBe(true);
  });

  it("rejects cross-site and malformed mutation origins", () => {
    const crossSite = new Request("https://kampusum.example/api/moderation/reports", {
      method: "PATCH",
      headers: {
        Origin: "https://attacker.example",
        "Sec-Fetch-Site": "cross-site",
      },
    });
    const malformed = new Request("https://kampusum.example/api/moderation/reports", {
      method: "PATCH",
      headers: { Origin: "not-a-url" },
    });

    expect(isTrustedMutationRequest(crossSite)).toBe(false);
    expect(isTrustedMutationRequest(malformed)).toBe(false);
  });
});
