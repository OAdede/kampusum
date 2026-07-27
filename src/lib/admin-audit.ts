import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  adminActivityKinds,
  type AdminActivityKind,
} from "@/lib/admin-activity-types";

// Re-exported from the shared vocabulary so writer and reader cannot drift.
export const adminAuditActions = adminActivityKinds;

export type AdminAuditAction = AdminActivityKind;

type AuditClient = Pick<Prisma.TransactionClient, "adminAuditEvent">;

interface AdminAuditInput {
  action: AdminAuditAction;
  actorId?: string | null;
  actorLabel: string;
  title: string;
  detail: string;
  subjectType: string;
  subjectId?: string | null;
  subjectLabel: string;
  universityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  occurredAt?: Date;
}

function compact(value: string, maxLength: number): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength - 1).trimEnd()}…`
    : normalized;
}

export async function recordAdminAuditEvent(
  client: AuditClient,
  input: AdminAuditInput,
) {
  return client.adminAuditEvent.create({
    data: {
      action: input.action,
      actorId: input.actorId ?? null,
      actorLabel: compact(input.actorLabel || "Kampüsüm sistemi", 120),
      title: compact(input.title, 160),
      detail: compact(input.detail, 240),
      subjectType: compact(input.subjectType, 80),
      subjectId: input.subjectId ?? null,
      subjectLabel: compact(input.subjectLabel, 160),
      universityId: input.universityId ?? null,
      metadata: input.metadata,
      occurredAt: input.occurredAt,
    },
  });
}
