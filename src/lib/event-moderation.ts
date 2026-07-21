import "server-only";

import type { EventCandidateModerationItem, EventSourceHealthItem } from "@/lib/event-moderation-types";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import type { CampusViewer } from "@/lib/viewer";

export async function getPendingEventCandidates(
  viewer: CampusViewer,
  requestedUniversityId: string | null = null,
): Promise<EventCandidateModerationItem[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole === "STUDENT") return [];
  const universityId = viewer.systemRole === "ADMIN"
    ? requestedUniversityId
    : viewer.university.id;

  const candidates = await getPrisma().eventCandidate.findMany({
    where: {
      ...(universityId ? { universityId } : {}),
      status: "PENDING_REVIEW",
      startsAt: { gte: new Date() },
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
      universityId: true,
      university: { select: { name: true } },
      source: { select: { id: true, name: true, feedUrl: true, kind: true } },
    },
  });

  return candidates.map(({ university, ...candidate }) => ({
    ...candidate,
    universityName: university.name,
    startsAt: candidate.startsAt.toISOString(),
    endsAt: candidate.endsAt?.toISOString() ?? null,
    detectedAt: candidate.detectedAt.toISOString(),
  }));
}

export async function getEventSourceHealth(
  viewer: CampusViewer,
  requestedUniversityId: string | null = null,
): Promise<EventSourceHealthItem[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole !== "ADMIN") return [];
  const universityId = requestedUniversityId;
  const activeCandidateCutoff = new Date();

  const sources = await getPrisma().eventSource.findMany({
    where: universityId ? { universityId } : {},
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      feedUrl: true,
      kind: true,
      status: true,
      nextFetchAt: true,
      lastSuccessAt: true,
      fetchIntervalMinutes: true,
      consecutiveFailures: true,
      lastError: true,
      universityId: true,
      university: { select: { name: true } },
      _count: {
        select: {
          candidates: {
            where: { status: "PENDING_REVIEW", startsAt: { gte: activeCandidateCutoff } },
          },
        },
      },
    },
  });

  return sources.map((source) => ({
    id: source.id,
    universityId: source.universityId,
    universityName: source.university.name,
    name: source.name,
    feedUrl: source.feedUrl,
    kind: source.kind,
    status: source.status,
    nextFetchAt: source.nextFetchAt.toISOString(),
    lastSuccessAt: source.lastSuccessAt?.toISOString() ?? null,
    fetchIntervalMinutes: source.fetchIntervalMinutes,
    consecutiveFailures: source.consecutiveFailures,
    lastError: source.lastError,
    pendingCandidateCount: source._count.candidates,
  }));
}
