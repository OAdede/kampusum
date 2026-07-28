import "server-only";

import { lookup } from "node:dns/promises";
import { request as httpsRequest } from "node:https";
import type { LookupFunction } from "node:net";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { assertSafeEventSourceUrl, buildEventSourceRequestUrl, eventFingerprint, eventImportRunStaleBefore, isPrivateNetworkAddress, parseEventFeed } from "@/lib/event-ingestion-core";
import { getPrisma } from "@/lib/prisma";

const eventSourceJobSchema = z.object({ sourceId: z.string().min(1).max(128) }).strict();
const MAX_FEED_BYTES = 2 * 1024 * 1024;

async function resolvePublicAddress(url: URL): Promise<{ address: string; family: number }> {
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateNetworkAddress(address))) {
    throw new Error("Event source resolved to a private or unavailable network address.");
  }
  return addresses[0];
}

async function requestPinnedFeed(
  url: URL,
  requestHeaders: Record<string, string>,
): Promise<{
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
}> {
  const resolved = await resolvePublicAddress(url);
  const pinnedLookup: LookupFunction = (_hostname, options, callback) => {
    if (options.all) {
      callback(null, [{ address: resolved.address, family: resolved.family }]);
      return;
    }
    callback(null, resolved.address, resolved.family);
  };

  return new Promise((resolve, reject) => {
    let settled = false;
    const finishReject = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    const request = httpsRequest(url, {
      method: "GET",
      headers: requestHeaders,
      lookup: pinnedLookup,
      servername: url.hostname,
      timeout: 15_000,
    }, (response) => {
      const status = response.statusCode || 500;
      if (status === 304 || (status >= 300 && status < 400)) {
        response.resume();
        if (!settled) {
          settled = true;
          resolve({ status, headers: response.headers, body: "" });
        }
        return;
      }

      const declaredLength = Number(response.headers["content-length"] || 0);
      if (declaredLength > MAX_FEED_BYTES) {
        response.destroy();
        finishReject(new Error("Event source response is too large."));
        return;
      }

      const chunks: Buffer[] = [];
      let received = 0;
      response.on("data", (chunk: Buffer | string) => {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        received += bytes.byteLength;
        if (received > MAX_FEED_BYTES) {
          response.destroy();
          finishReject(new Error("Event source response is too large."));
          return;
        }
        chunks.push(bytes);
      });
      response.on("end", () => {
        if (settled) return;
        settled = true;
        resolve({ status, headers: response.headers, body: Buffer.concat(chunks).toString("utf8") });
      });
      response.on("error", (error) => finishReject(error));
    });
    request.on("timeout", () => request.destroy(new Error("Event source request timed out.")));
    request.on("error", (error) => finishReject(error));
    request.end();
  });
}

async function fetchFeed(
  kind: "RSS" | "ICS" | "SDU_JSON",
  feedUrl: string,
  headers: { etag: string | null; lastModified: string | null },
): Promise<{ status: "NOT_MODIFIED" } | { status: "OK"; body: string; etag: string | null; lastModified: string | null }> {
  let url = buildEventSourceRequestUrl(kind, feedUrl);
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    let response: Awaited<ReturnType<typeof requestPinnedFeed>>;
    try {
      response = await requestPinnedFeed(url, {
          Accept: "application/json, application/rss+xml, application/atom+xml, application/xml, text/xml, text/calendar, text/plain;q=0.8",
          "User-Agent": "KampusumEventBot/1.0 (+https://kampusum-ecru.vercel.app)",
          ...(headers.etag ? { "If-None-Match": headers.etag } : {}),
          ...(headers.lastModified ? { "If-Modified-Since": headers.lastModified } : {}),
      });
    } catch (error) {
      const cause = error instanceof Error && error.cause && typeof error.cause === "object"
        ? error.cause as { code?: unknown; message?: unknown }
        : null;
      const code = typeof cause?.code === "string" ? ` (${cause.code})` : "";
      const detail = typeof cause?.message === "string" ? cause.message : error instanceof Error ? error.message : "unknown error";
      throw new Error(`Event source network request failed${code}: ${detail}`);
    }
    if (response.status === 304) return { status: "NOT_MODIFIED" };
    if (response.status >= 300 && response.status < 400) {
      const locationHeader = response.headers.location;
      const location = Array.isArray(locationHeader) ? locationHeader[0] : locationHeader;
      if (!location || redirectCount === 3) throw new Error("Event source redirected too many times.");
      url = assertSafeEventSourceUrl(new URL(location, url).toString());
      continue;
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Event source returned HTTP ${response.status}.`);
    }
    const etagHeader = response.headers.etag;
    const lastModifiedHeader = response.headers["last-modified"];
    return {
      status: "OK",
      body: response.body,
      etag: Array.isArray(etagHeader) ? etagHeader[0] || null : etagHeader || null,
      lastModified: Array.isArray(lastModifiedHeader) ? lastModifiedHeader[0] || null : lastModifiedHeader || null,
    };
  }
  throw new Error("Event source could not be fetched.");
}

function jsonPayload(value: Record<string, unknown>): Prisma.InputJsonObject {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonObject;
}

export async function enqueueDueEventSourceJobs(limit = 20): Promise<number> {
  const prisma = getPrisma();
  const sources = await prisma.eventSource.findMany({
    where: { status: "ACTIVE", nextFetchAt: { lte: new Date() } },
    orderBy: { nextFetchAt: "asc" },
    take: Math.min(Math.max(limit, 1), 50),
    select: { id: true, nextFetchAt: true },
  });
  for (const source of sources) {
    await prisma.backgroundJob.upsert({
      where: { idempotencyKey: `event-source:${source.id}:${source.nextFetchAt.toISOString()}` },
      create: {
        type: "EVENT_SOURCE_FETCH",
        idempotencyKey: `event-source:${source.id}:${source.nextFetchAt.toISOString()}`,
        payload: { sourceId: source.id },
      },
      update: {},
    });
  }
  return sources.length;
}

export async function cleanupStaleEventImportRuns(now = new Date()): Promise<number> {
  const { count } = await getPrisma().eventImportRun.updateMany({
    where: {
      status: "RUNNING",
      completedAt: null,
      startedAt: { lt: eventImportRunStaleBefore(now) },
    },
    data: {
      status: "FAILED",
      completedAt: now,
      errorSummary: "İçe aktarma çalışanı tamamlanmadan durdu; kayıt sonraki çalıştırmada güvenli biçimde yeniden işlenecek.",
    },
  });
  return count;
}

export async function processEventSourceJob(payload: unknown) {
  const parsed = eventSourceJobSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Invalid event source job payload.");
  const prisma = getPrisma();
  const source = await prisma.eventSource.findUnique({ where: { id: parsed.data.sourceId } });
  if (!source || source.status !== "ACTIVE") return { sourceId: parsed.data.sourceId, skipped: true };

  const run = await prisma.eventImportRun.create({
    data: { sourceId: source.id, status: "RUNNING" },
    select: { id: true },
  });
  const nextFetchAt = new Date(Date.now() + source.fetchIntervalMinutes * 60_000);

  try {
    const response = await fetchFeed(source.kind, source.feedUrl, { etag: source.etag, lastModified: source.lastModified });
    if (response.status === "NOT_MODIFIED") {
      await prisma.$transaction([
        prisma.eventSource.update({
          where: { id: source.id },
          data: { lastFetchedAt: new Date(), lastSuccessAt: new Date(), nextFetchAt, consecutiveFailures: 0, lastError: null },
        }),
        prisma.eventImportRun.update({ where: { id: run.id }, data: { status: "NOT_MODIFIED", completedAt: new Date() } }),
      ]);
      return { sourceId: source.id, notModified: true };
    }

    const parsedEvents = parseEventFeed(source.kind, response.body, source.name);
    let createdCount = 0;
    let updatedCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;
    const minimumDate = Date.now() - 7 * 24 * 60 * 60_000;
    const maximumDate = Date.now() + 2 * 365 * 24 * 60 * 60_000;

    for (const event of parsedEvents) {
      const alreadyEnded = event.endsAt ? event.endsAt.getTime() < Date.now() : event.startsAt.getTime() < minimumDate;
      if (alreadyEnded || event.startsAt.getTime() > maximumDate || (event.endsAt && event.endsAt <= event.startsAt)) {
        invalidCount += 1;
        continue;
      }
      const fingerprint = eventFingerprint(source.universityId, event);
      const existing = await prisma.eventCandidate.findUnique({
        where: { universityId_fingerprint: { universityId: source.universityId, fingerprint } },
        select: { id: true, sourceId: true, status: true },
      });
      if (!existing) {
        await prisma.eventCandidate.create({
          data: {
            sourceId: source.id,
            universityId: source.universityId,
            fingerprint,
            externalId: event.externalId,
            title: event.title,
            description: event.description,
            organizer: event.organizer,
            location: event.location,
            startsAt: event.startsAt,
            endsAt: event.endsAt,
            canonicalUrl: event.canonicalUrl,
            rawPayload: jsonPayload(event.raw),
          },
        });
        createdCount += 1;
      } else if (existing.status === "PENDING_REVIEW" && existing.sourceId === source.id) {
        await prisma.eventCandidate.update({
          where: { id: existing.id },
          data: {
            externalId: event.externalId,
            title: event.title,
            description: event.description,
            organizer: event.organizer,
            location: event.location,
            startsAt: event.startsAt,
            endsAt: event.endsAt,
            canonicalUrl: event.canonicalUrl,
            rawPayload: jsonPayload(event.raw),
          },
        });
        updatedCount += 1;
      } else {
        duplicateCount += 1;
      }
    }

    await prisma.$transaction([
      prisma.eventSource.update({
        where: { id: source.id },
        data: {
          etag: response.etag,
          lastModified: response.lastModified,
          lastFetchedAt: new Date(),
          lastSuccessAt: new Date(),
          nextFetchAt,
          consecutiveFailures: 0,
          lastError: null,
        },
      }),
      prisma.eventImportRun.update({
        where: { id: run.id },
        data: {
          status: "SUCCEEDED",
          fetchedCount: parsedEvents.length,
          createdCount,
          updatedCount,
          duplicateCount,
          invalidCount,
          completedAt: new Date(),
        },
      }),
    ]);
    return { sourceId: source.id, fetchedCount: parsedEvents.length, createdCount, updatedCount, duplicateCount, invalidCount };
  } catch (error) {
    const failures = source.consecutiveFailures + 1;
    const message = error instanceof Error ? error.message.slice(0, 2000) : "Unknown event import error";
    const retryMinutes = source.fetchIntervalMinutes * Math.min(2 ** failures, 16);
    await prisma.$transaction([
      prisma.eventSource.update({
        where: { id: source.id },
        data: {
          status: failures >= 5 ? "PAUSED" : "ACTIVE",
          lastFetchedAt: new Date(),
          nextFetchAt: new Date(Date.now() + retryMinutes * 60_000),
          consecutiveFailures: failures,
          lastError: message,
        },
      }),
      prisma.eventImportRun.update({ where: { id: run.id }, data: { status: "FAILED", errorSummary: message, completedAt: new Date() } }),
    ]);
    throw error;
  }
}
