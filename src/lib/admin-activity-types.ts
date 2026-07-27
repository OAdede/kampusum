// Single source of truth for the audit ledger vocabulary. `AdminAuditEvent.action`
// is a plain String column, so the writer (lib/admin-audit) and the reader
// (lib/admin-activity + the activity feed UI) previously kept two hand-mirrored
// lists; adding an action to one compiled cleanly and produced rows the reader
// dropped. Both now derive from this array, and the runtime narrowing in
// lib/admin-activity is sound because the array is the type.
export const adminActivityKinds = [
  "USER_REGISTERED",
  "ACCOUNT_DELETION_REQUESTED",
  "ACCOUNT_DELETED",
  "POST_CREATED",
  "POST_UPDATED",
  "POST_REMOVED",
  "RESOURCE_CREATED",
  "RESOURCE_UPDATED",
  "RESOURCE_REMOVED",
  "EVENT_CREATED",
  "EVENT_UPDATED",
  "EVENT_CANCELLED",
  "COMMUNITY_CREATED",
  "COMMUNITY_UPDATED",
  "COMMUNITY_REMOVED",
  "MODERATION_ACTION",
  "ADMIN_STUDENT_PREVIEW",
] as const;

export type AdminActivityKind = (typeof adminActivityKinds)[number];

export interface AdminActivityItem {
  id: string;
  kind: AdminActivityKind;
  actorId: string | null;
  actorName: string;
  title: string;
  detail: string;
  universityName: string;
  occurredAt: string;
  href: string | null;
}

export interface AdminActivitySummary {
  activeUniversityCount: number;
  totalUserCount: number;
  activeUserCount: number;
  pendingDeletionCount: number;
  completedDeletionCount: number;
}

export interface AdminActivitySnapshot {
  items: AdminActivityItem[];
  summary: AdminActivitySummary;
  generatedAt: string;
}
