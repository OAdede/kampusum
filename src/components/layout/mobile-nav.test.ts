import { describe, expect, it } from "vitest";

import { getMobileNavItems } from "@/components/layout/mobile-nav";

describe("mobile navigation authorization", () => {
  it("does not expose management navigation to students", () => {
    expect(getMobileNavItems("STUDENT").some((item) => item.management)).toBe(false);
  });

  it("shows the moderation entry to moderators", () => {
    expect(getMobileNavItems("MODERATOR")).toContainEqual(
      expect.objectContaining({
        href: "/yonetim/moderasyon",
        label: "Moderasyon",
        management: true,
      }),
    );
  });

  it("shows the management entry to administrators", () => {
    expect(getMobileNavItems("ADMIN")).toContainEqual(
      expect.objectContaining({
        href: "/yonetim/moderasyon",
        label: "Yönetim",
        management: true,
      }),
    );
  });
});
