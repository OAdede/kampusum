import { describe, expect, it } from "vitest";
import { universityCatalog } from "@/data/universities";
import { universityDetails } from "@/lib/universities";

describe("YÖK Atlas university catalog", () => {
  it("contains unique external identifiers", () => {
    expect(new Set(universityCatalog.map((item) => item.externalId)).size).toBe(universityCatalog.length);
  });

  it("produces unique stable slugs", () => {
    const slugs = universityCatalog.map((item) => universityDetails(item).slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("keeps Turkish names readable", () => {
    const sdu = universityCatalog.find((item) => item.name.includes("SÜLEYMAN DEMİREL"));
    expect(sdu).toBeDefined();
    expect(universityDetails(sdu!).name).toBe("Süleyman Demirel Üniversitesi");
  });
});
