import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { XMLParser } from "fast-xml-parser";

export type ParsedEvent = {
  externalId: string | null;
  title: string;
  description: string;
  organizer: string;
  location: string;
  startsAt: Date;
  endsAt: Date | null;
  canonicalUrl: string | null;
  raw: Record<string, unknown>;
};

function arrayOf<T>(value: T | T[] | null | undefined): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function textValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return textValue(record["#text"] ?? record["@_href"] ?? record["@_url"] ?? "");
  }
  return "";
}

function cleanText(value: unknown, maxLength: number): string {
  return textValue(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function parseDate(value: unknown): Date | null {
  const text = textValue(value);
  if (!text) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseTurkishDate(value: unknown, time = "12:00:00"): Date | null {
  const text = textValue(value);
  const match = text.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);
  if (!match) return parseDate(text);
  const [, day, month, year] = match;
  return parseDate(`${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${time}+03:00`);
}

function rssItems(document: Record<string, unknown>): Record<string, unknown>[] {
  const rss = document.rss as Record<string, unknown> | undefined;
  const channel = rss?.channel as Record<string, unknown> | undefined;
  const feed = document.feed as Record<string, unknown> | undefined;
  return [
    ...arrayOf(channel?.item),
    ...arrayOf(feed?.entry),
  ].filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"));
}

function parseRss(xml: string, sourceName: string): ParsedEvent[] {
  const parser = new XMLParser({ ignoreAttributes: false, trimValues: true, processEntities: false });
  const document = parser.parse(xml) as Record<string, unknown>;
  return rssItems(document).flatMap((item) => {
    const startsAt = parseDate(
      item.startDate ?? item.startdate ?? item["ev:startdate"] ?? item["event:start"] ?? item.dtstart ?? item.pubDate ?? item.published,
    );
    const title = cleanText(item.title, 120);
    if (!startsAt || title.length < 3) return [];
    const endsAt = parseDate(item.endDate ?? item.enddate ?? item["ev:enddate"] ?? item["event:end"] ?? item.dtend);
    const link = textValue(item.link);
    return [{
      externalId: textValue(item.guid ?? item.id) || null,
      title,
      description: cleanText(item.description ?? item.summary ?? item.content, 4000) || title,
      organizer: cleanText(item.organizer ?? item.author, 160) || sourceName,
      location: cleanText(item.location ?? item["ev:location"] ?? item["event:location"], 200) || "Üniversite kampüsü",
      startsAt,
      endsAt,
      canonicalUrl: /^https?:\/\//i.test(link) ? link : null,
      raw: item,
    }];
  });
}

function unfoldIcs(value: string): string[] {
  return value.replace(/\r\n[ \t]/g, "").replace(/\r/g, "").split("\n");
}

function decodeIcsText(value: string): string {
  return value.replace(/\\n/gi, " ").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
}

function parseIcsDate(raw: string, property: string): Date | null {
  const value = raw.trim();
  if (/^\d{8}$/.test(value)) {
    return new Date(`${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T00:00:00+03:00`);
  }
  const match = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!match) return parseDate(value);
  const [, year, month, day, hour, minute, second = "00", utc] = match;
  const timezone = utc ? "Z" : property.toUpperCase().includes("TZID=EUROPE/ISTANBUL") ? "+03:00" : "+03:00";
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}${timezone}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseIcs(ics: string, sourceName: string): ParsedEvent[] {
  const lines = unfoldIcs(ics);
  const events: Record<string, string>[] = [];
  let current: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current) events.push(current);
      current = null;
      continue;
    }
    if (!current) continue;
    const separator = line.indexOf(":");
    if (separator <= 0) continue;
    const property = line.slice(0, separator);
    current[property] = line.slice(separator + 1);
  }

  return events.flatMap((event) => {
    const startProperty = Object.keys(event).find((key) => key.toUpperCase().startsWith("DTSTART"));
    const endProperty = Object.keys(event).find((key) => key.toUpperCase().startsWith("DTEND"));
    const startsAt = startProperty ? parseIcsDate(event[startProperty], startProperty) : null;
    const title = decodeIcsText(event.SUMMARY || "").slice(0, 120);
    if (!startsAt || title.length < 3) return [];
    const url = decodeIcsText(event.URL || "");
    return [{
      externalId: decodeIcsText(event.UID || "") || null,
      title,
      description: decodeIcsText(event.DESCRIPTION || title).slice(0, 4000),
      organizer: decodeIcsText(event.ORGANIZER || sourceName).replace(/^mailto:/i, "").slice(0, 160),
      location: decodeIcsText(event.LOCATION || "Üniversite kampüsü").slice(0, 200),
      startsAt,
      endsAt: endProperty ? parseIcsDate(event[endProperty], endProperty) : null,
      canonicalUrl: /^https?:\/\//i.test(url) ? url : null,
      raw: event,
    }];
  });
}

function parseSduJson(body: string, sourceName: string): ParsedEvent[] {
  const document = JSON.parse(body) as { success?: unknown; data?: unknown };
  if (document.success !== true || !Array.isArray(document.data)) {
    throw new Error("SDU event source returned an invalid response.");
  }

  return document.data.flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const item = value as Record<string, unknown>;
    const title = cleanText(item.adi, 120);
    const description = cleanText(item.duyuruMetni, 4000) || title;
    const timeMatch = description.match(/\bsaat\s*([01]?\d|2[0-3])[:.]([0-5]\d)\b/i)
      ?? description.match(/(?:^|[^\d.])([01]?\d|2[0-3]):([0-5]\d)\b/);
    const startsAt = parseTurkishDate(item.tarih, timeMatch ? `${timeMatch[1].padStart(2, "0")}:${timeMatch[2]}:00` : undefined);
    if (!startsAt || title.length < 3) return [];

    const dateMatches = [...description.matchAll(/\b\d{1,2}\.\d{1,2}\.\d{4}\b/g)].map((match) => match[0]);
    const possibleEndDate = dateMatches.length > 1 ? parseTurkishDate(dateMatches.at(-1), "23:59:59") : null;
    const endsAt = possibleEndDate && possibleEndDate > startsAt ? possibleEndDate : null;
    const suppliedLink = textValue(item.link);
    const canonicalUrl = /^https?:\/\//i.test(suppliedLink)
      ? suppliedLink
      : "https://w3.sdu.edu.tr/Etkinlik/Arsiv";

    return [{
      externalId: textValue(item.etkinlikGuid) || null,
      title,
      description,
      organizer: cleanText(item.birimTamAdi, 160) || sourceName,
      location: cleanText(item.yapilacagiYer, 200) || "Üniversite kampüsü",
      startsAt,
      endsAt,
      canonicalUrl,
      raw: item,
    }];
  });
}

export type SupportedEventSourceKind = "RSS" | "ICS" | "SDU_JSON";

export function parseEventFeed(kind: SupportedEventSourceKind, body: string, sourceName: string): ParsedEvent[] {
  if (kind === "RSS") return parseRss(body, sourceName);
  if (kind === "ICS") return parseIcs(body, sourceName);
  return parseSduJson(body, sourceName);
}

export function buildEventSourceRequestUrl(kind: SupportedEventSourceKind, feedUrl: string, now = new Date()): URL {
  const url = assertSafeEventSourceUrl(feedUrl);
  if (kind !== "SDU_JSON") return url;

  const start = new Date(now.getTime() - 7 * 24 * 60 * 60_000);
  const end = new Date(now.getTime() + 2 * 365 * 24 * 60 * 60_000);
  url.searchParams.set("BaslangicTarihi", start.toISOString().slice(0, 10));
  url.searchParams.set("BitisTarihi", end.toISOString().slice(0, 10));
  url.searchParams.set("SkipCount", "0");
  url.searchParams.set("MaxResultCount", "500");
  return url;
}

function normalizeFingerprintPart(value: string): string {
  return value.normalize("NFKD").toLocaleLowerCase("tr-TR").replace(/[^a-z0-9]+/g, " ").trim();
}

export function eventFingerprint(universityId: string, event: Pick<ParsedEvent, "title" | "location" | "startsAt">): string {
  const source = [
    universityId,
    normalizeFingerprintPart(event.title),
    event.startsAt.toISOString(),
    normalizeFingerprintPart(event.location),
  ].join("|");
  return createHash("sha256").update(source).digest("hex");
}

export function isPrivateNetworkAddress(value: string): boolean {
  const host = value.replace(/^\[|\]$/g, "").toLowerCase();
  if (isIP(host) === 4) {
    const [a, b] = host.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 168)) ||
      (a === 198 && (b === 18 || b === 19));
  }
  if (isIP(host) === 6) {
    const mappedV4 = host.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
    if (mappedV4) return isPrivateNetworkAddress(mappedV4);
    return host === "::" || host === "::1" || host.startsWith("fc") || host.startsWith("fd") ||
      /^fe[89ab]/.test(host) || host.startsWith("ff") || host.startsWith("2001:db8:");
  }
  return host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local");
}

export function assertSafeEventSourceUrl(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Event source must use a credential-free HTTPS URL.");
  const host = url.hostname.toLowerCase();
  if (isPrivateNetworkAddress(host)) throw new Error("Private network event sources are not allowed.");
  return url;
}
