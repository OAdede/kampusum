export interface EventCandidateModerationItem {
  id: string;
  universityId: string;
  universityName: string;
  title: string;
  description: string;
  organizer: string;
  location: string;
  startsAt: string;
  endsAt: string | null;
  canonicalUrl: string | null;
  detectedAt: string;
  source: {
    id: string;
    name: string;
    feedUrl: string;
    kind: "RSS" | "ICS" | "SDU_JSON";
  };
}

export interface EventSourceHealthItem {
  id: string;
  universityId: string;
  universityName: string;
  name: string;
  feedUrl: string;
  kind: "RSS" | "ICS" | "SDU_JSON";
  status: "ACTIVE" | "PAUSED" | "DISABLED";
  nextFetchAt: string;
  lastSuccessAt: string | null;
  fetchIntervalMinutes: number;
  consecutiveFailures: number;
  lastError: string | null;
  pendingCandidateCount: number;
}

export type EventSourceHealthState = "HEALTHY" | "UNVERIFIED" | "DEGRADED" | "STALE" | "INACTIVE";

export function getEventSourceHealthState(
  source: Pick<EventSourceHealthItem, "status" | "lastSuccessAt" | "consecutiveFailures" | "fetchIntervalMinutes">,
  now = Date.now(),
): EventSourceHealthState {
  if (source.status !== "ACTIVE") return "INACTIVE";
  if (source.consecutiveFailures > 0) return "DEGRADED";
  if (!source.lastSuccessAt) return "UNVERIFIED";
  const staleAfterMs = Math.max(source.fetchIntervalMinutes * 2 * 60_000, 48 * 60 * 60_000);
  return now - new Date(source.lastSuccessAt).getTime() > staleAfterMs ? "STALE" : "HEALTHY";
}
