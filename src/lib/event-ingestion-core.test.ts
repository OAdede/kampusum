import { describe, expect, it } from "vitest";

import { assertSafeEventSourceUrl, eventFingerprint, isPrivateNetworkAddress, parseEventFeed } from "@/lib/event-ingestion-core";

describe("event ingestion core", () => {
  it("parses RSS event entries", () => {
    const rss = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0" xmlns:ev="https://example.edu/event">
        <channel>
          <item>
            <guid>theatre-1</guid>
            <title>Kampüs Tiyatro Gösterisi</title>
            <description><![CDATA[<p>Öğrenci toplulukları tiyatro gösterisi.</p>]]></description>
            <ev:startdate>2026-09-10T19:30:00+03:00</ev:startdate>
            <ev:enddate>2026-09-10T21:00:00+03:00</ev:enddate>
            <ev:location>Doğu Yerleşkesi</ev:location>
            <link>https://example.edu/events/theatre-1</link>
          </item>
        </channel>
      </rss>`;

    const events = parseEventFeed("RSS", rss, "Örnek Üniversitesi");
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      externalId: "theatre-1",
      title: "Kampüs Tiyatro Gösterisi",
      location: "Doğu Yerleşkesi",
      organizer: "Örnek Üniversitesi",
      canonicalUrl: "https://example.edu/events/theatre-1",
    });
    expect(events[0].startsAt.toISOString()).toBe("2026-09-10T16:30:00.000Z");
  });

  it("parses unfolded ICS events in Europe/Istanbul time", () => {
    const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:conference-1\r\nSUMMARY:Yapay Zekâ Konferansı\r\nDESCRIPTION:Kampüs genelinde düzenlenen konferans.\r\nLOCATION:Konferans Salonu\r\nDTSTART;TZID=Europe/Istanbul:20261015T100000\r\nDTEND;TZID=Europe/Istanbul:20261015T120000\r\nURL:https://example.edu/events/conference-1\r\nEND:VEVENT\r\nEND:VCALENDAR`;
    const events = parseEventFeed("ICS", ics, "Örnek Üniversitesi");
    expect(events).toHaveLength(1);
    expect(events[0].startsAt.toISOString()).toBe("2026-10-15T07:00:00.000Z");
    expect(events[0].endsAt?.toISOString()).toBe("2026-10-15T09:00:00.000Z");
  });

  it("creates stable fingerprints and blocks private source URLs", () => {
    const event = { title: "Kampüs Tiyatro Gösterisi", location: "Ana Salon", startsAt: new Date("2026-09-10T16:30:00.000Z") };
    expect(eventFingerprint("university-1", event)).toBe(eventFingerprint("university-1", event));
    expect(() => assertSafeEventSourceUrl("http://example.edu/feed.xml")).toThrow(/HTTPS/);
    expect(() => assertSafeEventSourceUrl("https://127.0.0.1/feed.xml")).toThrow(/Private network/);
    expect(isPrivateNetworkAddress("::1")).toBe(true);
    expect(isPrivateNetworkAddress("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateNetworkAddress("93.184.216.34")).toBe(false);
    expect(assertSafeEventSourceUrl("https://example.edu/feed.xml").hostname).toBe("example.edu");
  });
});
