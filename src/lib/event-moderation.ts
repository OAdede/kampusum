import "server-only";

import type { EventCandidateModerationItem, EventSourceHealthItem } from "@/lib/event-moderation-types";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import type { CampusViewer } from "@/lib/viewer";

export async function getPendingEventCandidates(
  viewer: CampusViewer,
): Promise<EventCandidateModerationItem[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole === "STUDENT") return [];

  const candidates = await getPrisma().eventCandidate.findMany({
    where: {
      universityId: viewer.university.id,
      status: "PENDING_REVIEW",
      startsAt: { gte: new Date(Date.now() - 24 * 60 * 60_000) },
    },
    orderBy: [{ startsAt: "asc" }, { detectedAt: "asc" }],
    take: 100,
    select: {
      id: true,
      title: true,
      description: true,
      organizer: true,
      location: true,
      startsAt: true,
      endsAt: true,
      canonicalUrl: true,
      detectedAt: true,
      source: { select: { id: true, name: true, feedUrl: true, kind: true } },
    },
  });

  return candidates.map((candidate) => ({
    ...candidate,
    startsAt: candidate.startsAt.toISOString(),
    endsAt: candidate.endsAt?.toISOString() ?? null,
    detectedAt: candidate.detectedAt.toISOString(),
  }));
}

export async function getEventSourceHealth(viewer: CampusViewer): Promise<EventSourceHealthItem[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole !== "ADMIN") return [];

  const sources = await getPrisma().eventSource.findMany({
    where: { universityId: viewer.university.id },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      feedUrl: true,
      kind: true,
      status: true,
      nextFetchAt: true,
      lastSuccessAt: true,
      consecutiveFailures: true,
      lastError: true,
      _count: { select: { candidates: { where: { status: "PENDING_REVIEW" } } } },
    },
  });

  return sources.map((source) => ({
    id: source.id,
    name: source.name,
    feedUrl: source.feedUrl,
    kind: source.kind,
    status: source.status,
    nextFetchAt: source.nextFetchAt.toISOString(),
    lastSuccessAt: source.lastSuccessAt?.toISOString() ?? null,
    consecutiveFailures: source.consecutiveFailures,
    lastError: source.lastError,
    pendingCandidateCount: source._count.candidates,
  }));
}
