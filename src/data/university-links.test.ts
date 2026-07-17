import { describe, expect, it } from "vitest";
import { featuredUniversityExternalIds, officialLinksForUniversity } from "@/data/university-links";
import { universityCatalog } from "@/data/universities";

describe("official university links", () => {
  it("covers twenty featured universities from the current catalog", () => {
    const catalogIds = new Set(universityCatalog.map((item) => item.externalId));

    expect(featuredUniversityExternalIds).toHaveLength(20);
    expect(featuredUniversityExternalIds.every((externalId) => catalogIds.has(externalId))).toBe(true);
  });

  it("provides only secure and unique links", () => {
    for (const externalId of featuredUniversityExternalIds) {
      const links = officialLinksForUniversity(externalId);
      expect(links.length).toBeGreaterThan(1);
      expect(new Set(links.map((link) => `${link.type}:${link.url}`)).size).toBe(links.length);
      expect(links.every((link) => link.url.startsWith("https://"))).toBe(true);
    }
  });

  it("keeps a safe catalog fallback for every other university", () => {
    expect(officialLinksForUniversity(999_999)).toEqual([
      expect.objectContaining({ type: "CATALOG", url: "https://yokatlas.yok.gov.tr/universite.php" }),
    ]);
  });
});
