import type { CampusEvent } from "@/lib/mock-data";

export function selectFeaturedEvent(events: CampusEvent[]) {
  return events.find((event) => !event.cancelled);
}
