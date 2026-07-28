import { describe, expect, it } from "vitest";

import { assertSafeEventSourceUrl, buildEventSourceRequestUrl, eventFingerprint, eventImportRunStaleBefore, isPrivateNetworkAddress, parseEventFeed } from "@/lib/event-ingestion-core";

describe("event ingestion core", () => {
  it("uses a bounded cutoff for orphaned import runs", () => {
    const now = new Date("2026-07-28T12:00:00.000Z");
    expect(eventImportRunStaleBefore(now).toISOString()).toBe("2026-07-28T11:45:00.000Z");
    expect(eventImportRunStaleBefore(now, 1).toISOString()).toBe("2026-07-28T11:59:00.000Z");
  });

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

  it("parses the official SDU event JSON response and preserves an ongoing event", () => {
    const body = JSON.stringify({
      success: true,
      data: [{
        tarih: "01.07.2026",
        etkinlikGuid: "sdu-event-1",
        adi: "Ateşin Estetiği: Simurg",
        yapilacagiYer: "GSF Sergi Salonu",
        duyuruMetni: "01.07.2026 Çarşamba günü saat 14:00'te açılacaktır. Sergi 01.07.2026-20.07.2026 tarihleri arasında açıktır.",
        birimTamAdi: "Güzel Sanatlar Fakültesi",
        link: "",
        afisUrl: "https://etkinlik.sdu.edu.tr/poster",
      }],
    });

    const events = parseEventFeed("SDU_JSON", body, "SDÜ Resmî Etkinlikleri");
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      externalId: "sdu-event-1",
      title: "Ateşin Estetiği: Simurg",
      location: "GSF Sergi Salonu",
      organizer: "Güzel Sanatlar Fakültesi",
      canonicalUrl: "https://w3.sdu.edu.tr/Etkinlik/Arsiv",
    });
    expect(events[0].startsAt.toISOString()).toBe("2026-07-01T11:00:00.000Z");
    expect(events[0].endsAt?.toISOString()).toBe("2026-07-20T20:59:59.000Z");
  });

  it("adds a bounded rolling window to the official SDU source", () => {
    const url = buildEventSourceRequestUrl(
      "SDU_JSON",
      "https://w3.sdu.edu.tr/Etkinlik/GetEtkinliklerAsync",
      new Date("2026-07-16T09:00:00.000Z"),
    );
    expect(url.searchParams.get("BaslangicTarihi")).toBe("2026-07-09");
    expect(url.searchParams.get("BitisTarihi")).toBe("2028-07-15");
    expect(url.searchParams.get("MaxResultCount")).toBe("500");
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

  it("blocks every IPv4-mapped IPv6 form that resolves to a private address", () => {
    // Dotted-quad mapped form (link-local cloud metadata address).
    expect(isPrivateNetworkAddress("::ffff:169.254.169.254")).toBe(true);
    // Hex mapped form of the same 169.254.169.254 address (the bypass being fixed).
    expect(isPrivateNetworkAddress("::ffff:a9fe:a9fe")).toBe(true);
    // Fully expanded mapped form of 169.254.169.254.
    expect(isPrivateNetworkAddress("0:0:0:0:0:ffff:a9fe:a9fe")).toBe(true);
    // Hex mapped loopback 127.0.0.1.
    expect(isPrivateNetworkAddress("::ffff:7f00:1")).toBe(true);
    // A genuine public IPv6 address must still be allowed.
    expect(isPrivateNetworkAddress("2606:4700:4700::1111")).toBe(false);

    // The URL guard must reject the hex mapped metadata address...
    expect(() => assertSafeEventSourceUrl("https://[::ffff:a9fe:a9fe]/feed.xml")).toThrow(/Private network/);
    // ...while still accepting a real public IPv6 host.
    expect(() => assertSafeEventSourceUrl("https://[2606:4700:4700::1111]/feed.xml")).not.toThrow();
  });
});
