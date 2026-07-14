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
    type SubjectOwner = { id: string; name: string | null; role: "STUDENT" | "MODERATOR" | "ADMIN" };
    let subject: { label: string; preview: string; owner: SubjectOwner } | null = null;
    if (report.subjectType === "POST") {
      const value = await prisma.post.findFirst({ where, select: { content: true, author: { select: { id: true, name: true, role: true } } } });
      if (value) subject = { label: "Gönderi", preview: value.content, owner: value.author };
    } else if (report.subjectType === "REPLY") {
      const value = await prisma.postReply.findFirst({
        where: { id: report.subjectId, post: { universityId: viewer.university.id } },
        select: { content: true, author: { select: { id: true, name: true, role: true } } },
      });
      if (value) subject = { label: "Yanıt", preview: value.content, owner: value.author };
    } else if (report.subjectType === "RESOURCE") {
      const value = await prisma.resource.findFirst({ where, select: { title: true, description: true, owner: { select: { id: true, name: true, role: true } } } });
      if (value) subject = { label: value.title, preview: value.description || "Açıklama yok.", owner: value.owner };
    } else if (report.subjectType === "EVENT") {
      const value = await prisma.event.findFirst({ where, select: { title: true, description: true, createdBy: { select: { id: true, name: true, role: true } } } });
      if (value?.createdBy) subject = { label: value.title, preview: value.description || "Açıklama yok.", owner: value.createdBy };
    } else if (report.subjectType === "COMMUNITY") {
      const value = await prisma.community.findFirst({ where, select: { name: true, description: true, createdBy: { select: { id: true, name: true, role: true } } } });
      if (value?.createdBy) subject = { label: value.name, preview: value.description || "Açıklama yok.", owner: value.createdBy };
    } else if (report.subjectType === "MESSAGE") {
      const value = await prisma.directMessage.findFirst({
        where: { id: report.subjectId, conversation: { universityId: viewer.university.id } },
        select: { body: true, sender: { select: { id: true, name: true, role: true } } },
      });
      if (value) subject = { label: "Özel mesaj", preview: value.body || "Mesaj silinmiş.", owner: value.sender };
    } else {
      const value = await prisma.user.findFirst({
        where: { id: report.subjectId, universityId: viewer.university.id },
        select: { id: true, name: true, headline: true, bio: true, role: true },
      });
      if (value) subject = {
        label: `Profil · ${value.name || "Kampüs kullanıcısı"}`,
        preview: value.bio || value.headline || "Profil açıklaması eklenmemiş.",
        owner: { id: value.id, name: value.name, role: value.role },
      };
    }

    return {
      id: report.id,
      subjectType: report.subjectType as ModerationQueueItem["subjectType"],
      subjectId: report.subjectId,
      subjectLabel: subject?.label || (report.subjectType === "USER" ? "Profil artık bulunmuyor" : "İçerik artık bulunmuyor"),
      subjectPreview: truncate(subject?.preview || (report.subjectType === "USER" ? "Profil erişilebilir olmayabilir." : "İçerik yayından kaldırılmış olabilir.")),
      reason: report.reason,
      details: report.details || "Ek açıklama yok.",
      reporter: report.reporter.name || report.reporter.email || "Kampüs kullanıcısı",
      createdAt: report.createdAt.toISOString(),
      subjectOwnerId: subject?.owner.id,
      subjectOwnerName: subject?.owner.name || undefined,
      subjectOwnerRole: subject?.owner.role,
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
