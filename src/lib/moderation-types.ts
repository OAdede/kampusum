export interface ModerationQueueItem {
  id: string;
  universityId: string;
  universityName: string;
  subjectType: "POST" | "REPLY" | "RESOURCE" | "EVENT" | "COMMUNITY" | "USER" | "MESSAGE";
  subjectId: string;
  subjectLabel: string;
  subjectPreview: string;
  reason: "SPAM" | "HARASSMENT" | "PRIVACY" | "COPYRIGHT" | "MISLEADING" | "OTHER";
  details: string;
  reporter: string;
  createdAt: string;
  subjectOwnerId?: string;
  subjectOwnerName?: string;
  subjectOwnerRole?: "STUDENT" | "MODERATOR" | "ADMIN";
}

export interface SuspendedCampusUser {
  id: string;
  universityId: string;
  universityName: string;
  name: string;
  email: string;
  reason: string;
  suspendedAt: string;
  systemRole: "STUDENT" | "MODERATOR" | "ADMIN";
}
