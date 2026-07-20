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
  consecutiveFailures: number;
  lastError: string | null;
  pendingCandidateCount: number;
}
