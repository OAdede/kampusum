import { describe, expect, it } from "vitest";
import { classifyCampusLink, toCampusLinkItem } from "@/lib/campus-links-core";

describe("campus links", () => {
  it("maps database link types to presentation kinds", () => {
    expect(classifyCampusLink("WEBSITE", "Resmî site", "https://example.edu.tr")).toBe(
      "OFFICIAL_WEBSITE",
    );
    expect(classifyCampusLink("ACADEMIC_CALENDAR", "Akademik takvim", "https://example.edu.tr/takvim")).toBe(
      "ACADEMIC_CALENDAR",
    );
  });

  it("recognizes dining links stored under the generic database type", () => {
    expect(
      classifyCampusLink("OTHER", "Yemekhane ve aylık yemek listesi", "https://example.edu.tr/yemek"),
    ).toBe("DINING_HALL");
  });

  it("rejects non-HTTPS links before they reach the UI", () => {
    expect(
      toCampusLinkItem({
        id: "link-1",
        type: "WEBSITE",
        title: "Güvensiz bağlantı",
        url: "http://example.edu.tr",
        sourceName: "Example Üniversitesi",
        sourceVerifiedAt: new Date(),
      }),
    ).toBeNull();
  });
});
