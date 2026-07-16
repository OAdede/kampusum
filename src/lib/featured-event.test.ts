import { describe, expect, it } from "vitest";
import { selectFeaturedEvent } from "@/lib/featured-event";
import type { CampusEvent } from "@/lib/mock-data";

function event(id: string, cancelled = false): CampusEvent {
  return {
    id,
    day: "11",
    month: "KAS",
    title: id,
    organizer: "Kampüsüm",
    time: "09:00",
    location: "Kampüs",
    category: "Sosyal",
    attendeeCount: 0,
    capacity: null,
    accent: "blue",
    description: "Etkinlik açıklaması",
    cancelled,
  };
}

describe("selectFeaturedEvent", () => {
  it("iptal edilen ilk kaydı atlayıp sıradaki aktif etkinliği seçer", () => {
    expect(selectFeaturedEvent([event("iptal", true), event("aktif")])?.id).toBe("aktif");
  });

  it("yalnızca iptal edilmiş etkinlikler varsa sonuç döndürmez", () => {
    expect(selectFeaturedEvent([event("iptal", true)])).toBeUndefined();
  });
});
