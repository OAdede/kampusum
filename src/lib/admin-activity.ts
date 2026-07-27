import "server-only";

import type {
  AdminActivityItem,
  AdminActivityKind,
  AdminActivitySnapshot,
} from "@/lib/admin-activity-types";
import type { CampusAdminViewer } from "@/lib/access-control";
import { adminAuditActions } from "@/lib/admin-audit";
import { SYSTEM_EDITOR_USER_ID } from "@/data/global-starter-content";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

const FEED_LIMIT = 80;

function managementHref(
  university: { id: string } | null,
  subjectType: string,
): string {
  const query = university ? `?universite=${encodeURIComponent(university.id)}` : "";
  const anchor = subjectType === "EVENT"
    ? "resmi-etkinlikler"
    : subjectType === "REPORT" || subjectType === "USER"
      ? "kullanici-bildirimleri"
      : "platform-hareketleri";
  return `/yonetim/moderasyon${query}#${anchor}`;
}

function isAdminActivityKind(value: string): value is AdminActivityKind {
  return (adminAuditActions as readonly string[]).includes(value);
}

export async function getAdminActivity(
  viewer: CampusAdminViewer,
  universityId: string | null = null,
): Promise<AdminActivitySnapshot> {
  // Mirrors resolveAdminStudentPreview/getAdminCampusFeedPreview: an admin whose
  // account has been suspended must not keep platform-wide read access, even if
  // a caller reaches this helper without going through requireCampusAdminViewer.
  if (
    viewer.systemRole !== "ADMIN" ||
    viewer.accountStatus !== "ACTIVE" ||
    viewer.id === "demo-student" ||
    !hasDatabaseConfig()
  ) {
    return {
      items: [],
      summary: {
        activeUniversityCount: 0,
        totalUserCount: 0,
        activeUserCount: 0,
        pendingDeletionCount: 0,
        completedDeletionCount: 0,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  const prisma = getPrisma();
  const campusWhere = universityId ? { universityId } : {};
  const realUserWhere = {
    id: { not: SYSTEM_EDITOR_USER_ID },
    ...campusWhere,
  };
  const deletionWhere = universityId ? { user: { universityId } } : {};

  const [
    auditEvents,
    activeUniversityCount,
    totalUserCount,
    activeUserCount,
    pendingDeletionCount,
    completedDeletionCount,
  ] = await Promise.all([
    prisma.adminAuditEvent.findMany({
      where: campusWhere,
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: FEED_LIMIT,
      select: {
        id: true,
        action: true,
        actorId: true,
        actorLabel: true,
        title: true,
        detail: true,
        subjectType: true,
        occurredAt: true,
        actor: { select: { name: true, accountStatus: true } },
        university: { select: { id: true, name: true } },
      },
    }),
    prisma.university.count({
      where: universityId ? { id: universityId, isActive: true } : { isActive: true },
    }),
    prisma.user.count({ where: realUserWhere }),
    prisma.user.count({ where: { ...realUserWhere, accountStatus: "ACTIVE" } }),
    prisma.accountDeletionRequest.count({
      where: {
        ...deletionWhere,
        state: { in: ["DELETION_PENDING", "PROCESSING", "FAILED_RETRYABLE"] },
      },
    }),
    prisma.accountDeletionRequest.count({
      where: { ...deletionWhere, state: "COMPLETED" },
    }),
  ]);

  const items: AdminActivityItem[] = auditEvents.flatMap((event) => {
    if (!isAdminActivityKind(event.action)) return [];
    const actorName = event.actor?.accountStatus === "DELETED"
      ? "Anonimleştirilmiş kullanıcı"
      : event.actor?.name || event.actorLabel;
    return [{
      id: event.id,
      kind: event.action,
      actorId: event.actorId,
      actorName,
      title: event.title,
      detail: event.detail,
      universityName: event.university?.name ?? "Tüm Kampüsler",
      occurredAt: event.occurredAt.toISOString(),
      href: managementHref(event.university, event.subjectType),
    }];
  });

  return {
    items,
    summary: {
      activeUniversityCount,
      totalUserCount,
      activeUserCount,
      pendingDeletionCount,
      completedDeletionCount,
    },
    generatedAt: new Date().toISOString(),
  };
}
