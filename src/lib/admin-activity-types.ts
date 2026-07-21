export type AdminActivityKind =
  | "USER_REGISTERED"
  | "ACCOUNT_DELETION_REQUESTED"
  | "ACCOUNT_DELETED"
  | "POST_CREATED"
  | "POST_UPDATED"
  | "POST_REMOVED"
  | "RESOURCE_CREATED"
  | "RESOURCE_UPDATED"
  | "RESOURCE_REMOVED"
  | "EVENT_CREATED"
  | "EVENT_UPDATED"
  | "EVENT_CANCELLED"
  | "COMMUNITY_CREATED"
  | "COMMUNITY_UPDATED"
  | "COMMUNITY_REMOVED"
  | "MODERATION_ACTION";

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
