export type AdminActivityKind =
  | "USER_REGISTERED"
  | "ACCOUNT_DELETION_REQUESTED"
  | "ACCOUNT_DELETED"
  | "POST_CREATED"
  | "RESOURCE_CREATED"
  | "EVENT_CREATED"
  | "EVENT_CANCELLED"
  | "COMMUNITY_CREATED"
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
