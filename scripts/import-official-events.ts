import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import type { Prisma } from "../src/generated/prisma/client";
import { PrismaClient } from "../src/generated/prisma/client";
import { buildEventSourceRequestUrl, eventFingerprint, parseEventFeed } from "../src/lib/event-ingestion-core";
import { normalizePostgresConnectionString, postgresSchemaFromConnectionString } from "../src/lib/database-url";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to import official events.");

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: normalizePostgresConnectionString(connectionString) },
    { schema: postgresSchemaFromConnectionString(connectionString) },
  ),
});

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

function jsonPayload(value: Record<string, unknown>): Prisma.InputJsonObject {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonObject;
}

async function importSource(source: {
  id: string;
  universityId: string;
  name: string;
  feedUrl: string;
  fetchIntervalMinutes: number;
  consecutiveFailures: number;
}) {
  const run = await prisma.eventImportRun.create({
    data: { sourceId: source.id, status: "RUNNING" },
    select: { id: true },
  });
  const nextFetchAt = new Date(Date.now() + source.fetchIntervalMinutes * 60_000);

  try {
    const requestUrl = buildEventSourceRequestUrl("SDU_JSON", source.feedUrl);
    const response = await fetch(requestUrl, {
      signal: AbortSignal.timeout(20_000),
      headers: {
        Accept: "application/json",
        "User-Agent": "KampusumEventBot/1.0 (+https://kampusum-ecru.vercel.app)",
      },
    });
    if (!response.ok) throw new Error(`Official event source returned HTTP ${response.status}.`);
    const body = await response.text();
    if (Buffer.byteLength(body, "utf8") > MAX_RESPONSE_BYTES) throw new Error("Official event source response is too large.");

    const events = parseEventFeed("SDU_JSON", body, source.name);
    let createdCount = 0;
    let updatedCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;
    const now = Date.now();
    const minimumDate = now - 7 * 24 * 60 * 60_000;
    const maximumDate = now + 2 * 365 * 24 * 60 * 60_000;

    for (const event of events) {
      const alreadyEnded = event.endsAt ? event.endsAt.getTime() < now : event.startsAt.getTime() < minimumDate;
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
          status: "ACTIVE",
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
          fetchedCount: events.length,
          createdCount,
          updatedCount,
          duplicateCount,
          invalidCount,
          completedAt: new Date(),
        },
      }),
    ]);
    return { source: source.name, fetchedCount: events.length, createdCount, updatedCount, duplicateCount, invalidCount };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 2000) : "Unknown official event import error";
    await prisma.$transaction([
      prisma.eventSource.update({
        where: { id: source.id },
        data: {
          lastFetchedAt: new Date(),
          nextFetchAt,
          consecutiveFailures: { increment: 1 },
          lastError: message,
        },
      }),
      prisma.eventImportRun.update({
        where: { id: run.id },
        data: { status: "FAILED", errorSummary: message, completedAt: new Date() },
      }),
    ]);
    throw error;
  }
}

async function main() {
  const sources = await prisma.eventSource.findMany({
    where: { kind: "SDU_JSON", status: { not: "DISABLED" } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      universityId: true,
      name: true,
      feedUrl: true,
      fetchIntervalMinutes: true,
      consecutiveFailures: true,
    },
  });
  if (!sources.length) throw new Error("No official JSON event source is configured.");

  const results = [];
  for (const source of sources) results.push(await importSource(source));
  console.info(JSON.stringify({ success: true, sources: results }));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
