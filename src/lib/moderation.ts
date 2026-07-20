import "server-only";

import type { ModerationQueueItem, SuspendedCampusUser } from "@/lib/moderation-types";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import type { CampusViewer } from "@/lib/viewer";

function truncate(value: string, length = 220): string {
  return value.length > length ? `${value.slice(0, length).trim()}…` : value;
}

export async function getModerationQueue(
  viewer: CampusViewer,
  requestedUniversityId: string | null = null,
): Promise<ModerationQueueItem[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole === "STUDENT") return [];
  const prisma = getPrisma();
  const universityId = viewer.systemRole === "ADMIN"
    ? requestedUniversityId
    : viewer.university.id;
  const reports = await prisma.contentReport.findMany({
    where: {
      ...(universityId ? { universityId } : {}),
      status: { in: ["OPEN", "REVIEWED"] },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true,
      subjectType: true,
      subjectId: true,
      reason: true,
      details: true,
      createdAt: true,
      universityId: true,
      university: { select: { name: true } },
      reporter: { select: { name: true, email: true } },
      evidence: { select: { authorId: true, snapshot: true } },
    },
  });

  return Promise.all(reports.map(async (report) => {
    const localWhere = { id: report.subjectId, universityId: report.universityId };
    const contentScopeWhere = viewer.systemRole === "ADMIN"
      ? {
          OR: [
            { scope: "LOCAL" as const, universityId: report.universityId },
            { scope: "GLOBAL" as const, universityId: null },
          ],
        }
      : { scope: "LOCAL" as const, universityId: report.universityId };
    const contentWhere = { id: report.subjectId, ...contentScopeWhere };
    type SubjectOwner = { id: string; name: string | null; role: "STUDENT" | "MODERATOR" | "ADMIN" };
    let subject: { label: string; preview: string; owner?: SubjectOwner } | null = null;
    if (report.subjectType === "POST") {
      const value = await prisma.post.findFirst({ where: contentWhere, select: { content: true, author: { select: { id: true, name: true, role: true } } } });
      if (value) subject = { label: "Gönderi", preview: value.content, owner: value.author };
    } else if (report.subjectType === "REPLY") {
      const value = await prisma.postReply.findFirst({
        where: { id: report.subjectId, post: contentScopeWhere },
        select: { content: true, author: { select: { id: true, name: true, role: true } } },
      });
      if (value) subject = { label: "Yanıt", preview: value.content, owner: value.author };
    } else if (report.subjectType === "RESOURCE") {
      const value = await prisma.resource.findFirst({ where: contentWhere, select: { title: true, description: true, owner: { select: { id: true, name: true, role: true } } } });
      if (value) subject = { label: value.title, preview: value.description || "Açıklama yok.", owner: value.owner };
    } else if (report.subjectType === "EVENT") {
      const value = await prisma.event.findFirst({ where: contentWhere, select: { title: true, description: true, createdBy: { select: { id: true, name: true, role: true } } } });
      if (value?.createdBy) subject = { label: value.title, preview: value.description || "Açıklama yok.", owner: value.createdBy };
    } else if (report.subjectType === "COMMUNITY") {
      const value = await prisma.community.findFirst({ where: localWhere, select: { name: true, description: true, createdBy: { select: { id: true, name: true, role: true } } } });
      if (value?.createdBy) subject = { label: value.name, preview: value.description || "Açıklama yok.", owner: value.createdBy };
    } else if (report.subjectType === "MESSAGE") {
      const value = await prisma.directMessage.findFirst({
        where: { id: report.subjectId, conversation: { universityId: report.universityId } },
        select: { body: true, sender: { select: { id: true, name: true, role: true } } },
      });
      if (value?.sender) subject = { label: "Özel mesaj", preview: value.body || "Mesaj silinmiş.", owner: value.sender };
    } else {
      const value = await prisma.user.findFirst({
        where: localWhere,
        select: { id: true, name: true, headline: true, bio: true, role: true },
      });
      if (value) subject = {
        label: `Profil · ${value.name || "Kampüs kullanıcısı"}`,
        preview: value.bio || value.headline || "Profil açıklaması eklenmemiş.",
        owner: { id: value.id, name: value.name, role: value.role },
      };
    }

    if (!subject && report.evidence?.snapshot && typeof report.evidence.snapshot === "object" && !Array.isArray(report.evidence.snapshot)) {
      const snapshot = report.evidence.snapshot as Record<string, unknown>;
      const stringField = (...keys: string[]) => keys.map((key) => snapshot[key]).find((value): value is string => typeof value === "string" && value.length > 0) || "";
      const labels: Record<string, string> = { POST: "Gönderi", REPLY: "Yanıt", RESOURCE: "Kaynak", EVENT: "Etkinlik", COMMUNITY: "Topluluk", MESSAGE: "Özel mesaj", USER: "Profil" };
      const owner = report.evidence.authorId
        ? await prisma.user.findUnique({ where: { id: report.evidence.authorId }, select: { id: true, name: true, role: true } })
        : null;
      subject = {
        label: stringField("title", "name") || labels[report.subjectType] || "İçerik",
        preview: stringField("content", "body", "description", "bio", "headline") || "Kanıt anlık görüntüsü kaydedildi.",
        owner: owner || undefined,
      };
    }

    return {
      id: report.id,
      universityId: report.universityId,
      universityName: report.university.name,
      subjectType: report.subjectType as ModerationQueueItem["subjectType"],
      subjectId: report.subjectId,
      subjectLabel: subject?.label || (report.subjectType === "USER" ? "Profil artık bulunmuyor" : "İçerik artık bulunmuyor"),
      subjectPreview: truncate(subject?.preview || (report.subjectType === "USER" ? "Profil erişilebilir olmayabilir." : "İçerik yayından kaldırılmış olabilir.")),
      reason: report.reason,
      details: report.details || "Ek açıklama yok.",
      reporter: report.reporter?.name || report.reporter?.email || "Silinmiş veya anonim kullanıcı",
      createdAt: report.createdAt.toISOString(),
      subjectOwnerId: subject?.owner?.id,
      subjectOwnerName: subject?.owner?.name || undefined,
      subjectOwnerRole: subject?.owner?.role,
    };
  }));
}

export async function getSuspendedUsers(
  viewer: CampusViewer,
  requestedUniversityId: string | null = null,
): Promise<SuspendedCampusUser[]> {
  if (!hasDatabaseConfig() || viewer.id === "demo-student" || viewer.systemRole === "STUDENT") return [];
  const universityId = viewer.systemRole === "ADMIN"
    ? requestedUniversityId
    : viewer.university.id;
  const users = await getPrisma().user.findMany({
    where: {
      ...(universityId ? { universityId } : {}),
      accountStatus: "SUSPENDED",
    },
    orderBy: { suspendedAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      suspensionReason: true,
      suspendedAt: true,
      role: true,
      universityId: true,
      university: { select: { name: true } },
    },
  });
  return users.flatMap((user) => user.universityId ? [{
    id: user.id,
    universityId: user.universityId,
    universityName: user.university?.name ?? "Üniversite bilgisi yok",
    name: user.name || "Kampüs kullanıcısı",
    email: user.email || "E-posta yok",
    reason: user.suspensionReason || "Gerekçe kaydedilmemiş.",
    suspendedAt: (user.suspendedAt || new Date()).toISOString(),
    systemRole: user.role,
  }] : []);
}
