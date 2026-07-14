import "server-only";

import type { ModerationQueueItem, SuspendedCampusUser } from "@/lib/moderation-types";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import type { CampusViewer } from "@/lib/viewer";

function truncate(value: string, length = 220): string {
  return value.length > length ? `${value.slice(0, length).trim()}…` : value;
}

export async function getModerationQueue(viewer: CampusViewer): Promise<ModerationQueueItem[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole === "STUDENT") return [];
  const prisma = getPrisma();
  const reports = await prisma.contentReport.findMany({
    where: { universityId: viewer.university.id, status: { in: ["OPEN", "REVIEWED"] } },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true,
      subjectType: true,
      subjectId: true,
      reason: true,
      details: true,
      createdAt: true,
      reporter: { select: { name: true, email: true } },
    },
  });

  return Promise.all(reports.map(async (report) => {
    const where = { id: report.subjectId, universityId: viewer.university.id };
    const subject = report.subjectType === "POST"
      ? await prisma.post.findFirst({ where, select: { content: true, author: { select: { id: true, name: true, role: true } } } })
      : report.subjectType === "REPLY"
        ? await prisma.postReply.findFirst({
            where: { id: report.subjectId, post: { universityId: viewer.university.id } },
            select: { content: true, author: { select: { id: true, name: true, role: true } } },
          })
        : report.subjectType === "RESOURCE"
          ? await prisma.resource.findFirst({ where, select: { title: true, description: true, owner: { select: { id: true, name: true, role: true } } } })
          : report.subjectType === "EVENT"
            ? await prisma.event.findFirst({ where, select: { title: true, description: true, createdBy: { select: { id: true, name: true, role: true } } } })
            : await prisma.community.findFirst({ where, select: { name: true, description: true, createdBy: { select: { id: true, name: true, role: true } } } });

    const label = subject && "content" in subject
      ? report.subjectType === "REPLY" ? "Yanıt" : "Gönderi"
      : subject && "title" in subject
        ? subject.title
        : subject && "name" in subject
          ? subject.name
          : "İçerik artık bulunmuyor";
    const preview = subject && "content" in subject
      ? subject.content
      : subject && "description" in subject
        ? subject.description || "Açıklama yok."
        : "İçerik yayından kaldırılmış olabilir.";
    const owner = subject
      ? "author" in subject
        ? subject.author
        : "owner" in subject
          ? subject.owner
          : subject.createdBy
      : null;

    return {
      id: report.id,
      subjectType: report.subjectType as ModerationQueueItem["subjectType"],
      subjectId: report.subjectId,
      subjectLabel: label,
      subjectPreview: truncate(preview),
      reason: report.reason,
      details: report.details || "Ek açıklama yok.",
      reporter: report.reporter.name || report.reporter.email || "Kampüs kullanıcısı",
      createdAt: report.createdAt.toISOString(),
      subjectOwnerId: owner?.id,
      subjectOwnerName: owner?.name || undefined,
      subjectOwnerRole: owner?.role,
    };
  }));
}

export async function getSuspendedUsers(viewer: CampusViewer): Promise<SuspendedCampusUser[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole === "STUDENT") return [];
  const users = await getPrisma().user.findMany({
    where: { universityId: viewer.university.id, accountStatus: "SUSPENDED" },
    orderBy: { suspendedAt: "desc" },
    take: 100,
    select: { id: true, name: true, email: true, suspensionReason: true, suspendedAt: true, role: true },
  });
  return users.map((user) => ({
    id: user.id,
    name: user.name || "Kampüs kullanıcısı",
    email: user.email || "E-posta yok",
    reason: user.suspensionReason || "Gerekçe kaydedilmemiş.",
    suspendedAt: (user.suspendedAt || new Date()).toISOString(),
    systemRole: user.role,
  }));
}
