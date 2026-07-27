import "server-only";

import {
  contentScopeMatches,
  evidenceAuthorScopeWhere,
  resolveEvidenceSubject,
  type ResolvedModerationSubject,
} from "@/lib/moderation-core";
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

  const isAdmin = viewer.systemRole === "ADMIN";

  // Collect subject ids per type (and evidence-author ids) so the queue resolves
  // with a small, fixed set of batched queries instead of one (or two) per row.
  const idsByType: Record<string, Set<string>> = {
    POST: new Set(),
    REPLY: new Set(),
    RESOURCE: new Set(),
    EVENT: new Set(),
    COMMUNITY: new Set(),
    MESSAGE: new Set(),
    USER: new Set(),
  };
  const evidenceAuthorIds = new Set<string>();
  for (const report of reports) {
    idsByType[report.subjectType]?.add(report.subjectId);
    if (report.evidence?.authorId) evidenceAuthorIds.add(report.evidence.authorId);
  }
  const idsOf = (type: string) => [...(idsByType[type] ?? [])];

  const ownerSelect = { id: true, name: true, role: true } as const;
  // Strongest viewer-level authorization applied next to each batched read
  // (defense in depth with the per-report in-memory scope pin below). A non-admin
  // moderator only reads their own university's LOCAL subjects and own-university
  // users; an admin may read across campuses but content must still be LOCAL or
  // GLOBAL with a null university.
  const contentScopeWhere = isAdmin
    ? { OR: [{ scope: "LOCAL" as const, ...(universityId ? { universityId } : {}) }, { scope: "GLOBAL" as const, universityId: null }] }
    : { scope: "LOCAL" as const, universityId: viewer.university.id };
  const universityScopeWhere = isAdmin
    ? (universityId ? { universityId } : {})
    : { universityId: viewer.university.id };
  const conversationScopeWhere = isAdmin
    ? (universityId ? { conversation: { universityId } } : {})
    : { conversation: { universityId: viewer.university.id } };
  // Evidence authors: a non-admin moderator must never load a cross-university
  // user row from a corrupted report. When the author is out of scope the query
  // simply omits it and the snapshot fallback runs with an undefined owner.
  const evidenceAuthorScope = evidenceAuthorScopeWhere(viewer.university.id, isAdmin);

  // One bounded findMany per subject type present (plus evidence authors),
  // filtered by the scopes above; the per-report scope pin still runs in memory.
  const [posts, replies, resources, events, communities, messages, users, evidenceAuthors] = await Promise.all([
    idsByType.POST.size
      ? prisma.post.findMany({ where: { id: { in: idsOf("POST") }, ...contentScopeWhere }, select: { id: true, content: true, universityId: true, scope: true, author: { select: ownerSelect } } })
      : [],
    idsByType.REPLY.size
      ? prisma.postReply.findMany({ where: { id: { in: idsOf("REPLY") }, post: contentScopeWhere }, select: { id: true, content: true, author: { select: ownerSelect }, post: { select: { universityId: true, scope: true } } } })
      : [],
    idsByType.RESOURCE.size
      ? prisma.resource.findMany({ where: { id: { in: idsOf("RESOURCE") }, ...contentScopeWhere }, select: { id: true, title: true, description: true, universityId: true, scope: true, owner: { select: ownerSelect } } })
      : [],
    idsByType.EVENT.size
      ? prisma.event.findMany({ where: { id: { in: idsOf("EVENT") }, ...contentScopeWhere }, select: { id: true, title: true, description: true, universityId: true, scope: true, createdBy: { select: ownerSelect } } })
      : [],
    idsByType.COMMUNITY.size
      ? prisma.community.findMany({ where: { id: { in: idsOf("COMMUNITY") }, ...universityScopeWhere }, select: { id: true, name: true, description: true, universityId: true, createdBy: { select: ownerSelect } } })
      : [],
    idsByType.MESSAGE.size
      ? prisma.directMessage.findMany({ where: { id: { in: idsOf("MESSAGE") }, ...conversationScopeWhere }, select: { id: true, body: true, sender: { select: ownerSelect }, conversation: { select: { universityId: true } } } })
      : [],
    idsByType.USER.size
      ? prisma.user.findMany({ where: { id: { in: idsOf("USER") }, ...universityScopeWhere }, select: { id: true, name: true, headline: true, bio: true, role: true, universityId: true } })
      : [],
    evidenceAuthorIds.size
      ? prisma.user.findMany({ where: { id: { in: [...evidenceAuthorIds] }, ...evidenceAuthorScope }, select: ownerSelect })
      : [],
  ]);

  const postById = new Map(posts.map((row) => [row.id, row]));
  const replyById = new Map(replies.map((row) => [row.id, row]));
  const resourceById = new Map(resources.map((row) => [row.id, row]));
  const eventById = new Map(events.map((row) => [row.id, row]));
  const communityById = new Map(communities.map((row) => [row.id, row]));
  const messageById = new Map(messages.map((row) => [row.id, row]));
  const userById = new Map(users.map((row) => [row.id, row]));
  const evidenceAuthorById = new Map(evidenceAuthors.map((row) => [row.id, row]));

  return reports.map((report) => {
    const scopeMatches = (entity: { universityId: string | null; scope: "LOCAL" | "GLOBAL" }) =>
      contentScopeMatches(entity, report.universityId, isAdmin);
    const localMatches = (universityId: string | null) => universityId === report.universityId;

    let subject: ResolvedModerationSubject | null = null;
    if (report.subjectType === "POST") {
      const value = postById.get(report.subjectId);
      if (value && scopeMatches(value)) subject = { label: "Gönderi", preview: value.content, owner: value.author };
    } else if (report.subjectType === "REPLY") {
      const value = replyById.get(report.subjectId);
      if (value && scopeMatches(value.post)) subject = { label: "Yanıt", preview: value.content, owner: value.author };
    } else if (report.subjectType === "RESOURCE") {
      const value = resourceById.get(report.subjectId);
      if (value && scopeMatches(value)) subject = { label: value.title, preview: value.description || "Açıklama yok.", owner: value.owner };
    } else if (report.subjectType === "EVENT") {
      const value = eventById.get(report.subjectId);
      if (value?.createdBy && scopeMatches(value)) subject = { label: value.title, preview: value.description || "Açıklama yok.", owner: value.createdBy };
    } else if (report.subjectType === "COMMUNITY") {
      const value = communityById.get(report.subjectId);
      if (value?.createdBy && localMatches(value.universityId)) subject = { label: value.name, preview: value.description || "Açıklama yok.", owner: value.createdBy };
    } else if (report.subjectType === "MESSAGE") {
      const value = messageById.get(report.subjectId);
      if (value?.sender && localMatches(value.conversation.universityId)) subject = { label: "Özel mesaj", preview: value.body || "Mesaj silinmiş.", owner: value.sender };
    } else {
      const value = userById.get(report.subjectId);
      if (value && localMatches(value.universityId)) subject = {
        label: `Profil · ${value.name || "Kampüs kullanıcısı"}`,
        preview: value.bio || value.headline || "Profil açıklaması eklenmemiş.",
        owner: { id: value.id, name: value.name, role: value.role },
      };
    }

    if (!subject) {
      const author = report.evidence?.authorId ? evidenceAuthorById.get(report.evidence.authorId) ?? null : null;
      subject = resolveEvidenceSubject(report.subjectType, report.evidence?.snapshot, author);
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
  });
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
