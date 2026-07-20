import "server-only";

import type {
  AdminActivityItem,
  AdminActivitySnapshot,
} from "@/lib/admin-activity-types";
import type { CampusAdminViewer } from "@/lib/access-control";
import { SYSTEM_EDITOR_USER_ID } from "@/data/global-starter-content";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

const QUERY_LIMIT = 24;
const FEED_LIMIT = 80;

function shorten(value: string, length = 120): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > length
    ? `${normalized.slice(0, length).trim()}…`
    : normalized;
}

function campusName(value: { name: string } | null): string {
  return value?.name ?? "Tüm Kampüsler";
}

function managementHref(
  university: { id: string } | null,
  anchor: string,
): string {
  const query = university ? `?universite=${encodeURIComponent(university.id)}` : "";
  return `/yonetim/moderasyon${query}#${anchor}`;
}

const moderationActionLabels = {
  REPORT_REVIEWED: "Bildirimi incelemeye aldı",
  REPORT_DISMISSED: "Bildirimi ihlal yok diyerek kapattı",
  CONTENT_HIDDEN: "İçeriği geçici olarak gizledi",
  CONTENT_REMOVED: "İçeriği yayından kaldırdı",
  CONTENT_RESTORED: "İçeriği yeniden yayına aldı",
  USER_SUSPENDED: "Kullanıcı hesabını kısıtladı",
  USER_RESTORED: "Kullanıcı hesabını yeniden açtı",
} as const;

export async function getAdminActivity(
  viewer: CampusAdminViewer,
  universityId: string | null = null,
): Promise<AdminActivitySnapshot> {
  if (
    viewer.systemRole !== "ADMIN" ||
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
    users,
    deletionRequests,
    posts,
    resources,
    events,
    communities,
    moderationActions,
    activeUniversityCount,
    totalUserCount,
    activeUserCount,
    pendingDeletionCount,
    completedDeletionCount,
  ] = await Promise.all([
    prisma.user.findMany({
      where: realUserWhere,
      orderBy: { createdAt: "desc" },
      take: QUERY_LIMIT,
      select: {
        id: true,
        name: true,
        createdAt: true,
        university: { select: { id: true, name: true } },
      },
    }),
    prisma.accountDeletionRequest.findMany({
      where: deletionWhere,
      orderBy: { updatedAt: "desc" },
      take: QUERY_LIMIT,
      select: {
        id: true,
        state: true,
        requestedAt: true,
        completedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            university: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.post.findMany({
      where: { authorId: { not: SYSTEM_EDITOR_USER_ID }, ...campusWhere },
      orderBy: { createdAt: "desc" },
      take: QUERY_LIMIT,
      select: {
        id: true,
        content: true,
        type: true,
        scope: true,
        createdAt: true,
        author: { select: { id: true, name: true } },
        university: { select: { id: true, name: true } },
      },
    }),
    prisma.resource.findMany({
      where: { ownerId: { not: SYSTEM_EDITOR_USER_ID }, ...campusWhere },
      orderBy: { createdAt: "desc" },
      take: QUERY_LIMIT,
      select: {
        id: true,
        title: true,
        category: true,
        scope: true,
        createdAt: true,
        owner: { select: { id: true, name: true } },
        university: { select: { id: true, name: true } },
      },
    }),
    prisma.event.findMany({
      where: campusWhere,
      orderBy: { createdAt: "desc" },
      take: QUERY_LIMIT,
      select: {
        id: true,
        title: true,
        originType: true,
        createdAt: true,
        cancelledAt: true,
        createdBy: { select: { id: true, name: true } },
        university: { select: { id: true, name: true } },
      },
    }),
    prisma.community.findMany({
      where: campusWhere,
      orderBy: { createdAt: "desc" },
      take: QUERY_LIMIT,
      select: {
        id: true,
        name: true,
        category: true,
        createdAt: true,
        createdBy: { select: { id: true, name: true } },
        university: { select: { id: true, name: true } },
      },
    }),
    prisma.moderationAction.findMany({
      where: campusWhere,
      orderBy: { createdAt: "desc" },
      take: QUERY_LIMIT,
      select: {
        id: true,
        action: true,
        subjectType: true,
        notes: true,
        createdAt: true,
        moderator: { select: { id: true, name: true } },
        university: { select: { id: true, name: true } },
      },
    }),
    prisma.university.count({
      where: universityId ? { id: universityId, isActive: true } : { isActive: true },
    }),
    prisma.user.count({ where: realUserWhere }),
    prisma.user.count({
      where: { ...realUserWhere, accountStatus: "ACTIVE" },
    }),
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

  const items: AdminActivityItem[] = [
    ...users.map((user) => ({
      id: `user-registered:${user.id}`,
      kind: "USER_REGISTERED" as const,
      actorId: user.id,
      actorName: user.name || "İsimsiz kullanıcı",
      title: "Kampüsüm'e kayıt oldu",
      detail: "Yeni kullanıcı hesabı oluşturuldu.",
      universityName: campusName(user.university),
      occurredAt: user.createdAt.toISOString(),
      href: managementHref(user.university, "platform-hareketleri"),
    })),
    ...deletionRequests.flatMap((request) => {
      const actorName = request.user.name || "Anonimleştirilmiş kullanıcı";
      const universityName = campusName(request.user.university);
      const requested: AdminActivityItem = {
        id: `deletion-requested:${request.id}`,
        kind: "ACCOUNT_DELETION_REQUESTED",
        actorId: request.user.id,
        actorName,
        title: "Hesabını silme talebi verdi",
        detail: "Hesap güvenli silme sırasına alındı.",
        universityName,
        occurredAt: request.requestedAt.toISOString(),
        href: managementHref(request.user.university, "platform-hareketleri"),
      };
      if (!request.completedAt || request.state !== "COMPLETED") return [requested];
      return [
        requested,
        {
          id: `account-deleted:${request.id}`,
          kind: "ACCOUNT_DELETED" as const,
          actorId: request.user.id,
          actorName,
          title: "Kampüsüm'den ayrıldı",
          detail: "Hesap silme ve anonimleştirme adımları tamamlandı.",
          universityName,
          occurredAt: request.completedAt.toISOString(),
          href: null,
        },
      ];
    }),
    ...posts.map((post) => ({
      id: `post-created:${post.id}`,
      kind: "POST_CREATED" as const,
      actorId: post.author.id,
      actorName: post.author.name || "İsimsiz kullanıcı",
      title: "Yeni paylaşım yaptı",
      detail: `${post.type} · ${post.scope === "GLOBAL" ? "Tüm Kampüsler" : "Yerel"} · ${shorten(post.content)}`,
      universityName: campusName(post.university),
      occurredAt: post.createdAt.toISOString(),
      href: managementHref(post.university, "platform-hareketleri"),
    })),
    ...resources.map((resource) => ({
      id: `resource-created:${resource.id}`,
      kind: "RESOURCE_CREATED" as const,
      actorId: resource.owner.id,
      actorName: resource.owner.name || "İsimsiz kullanıcı",
      title: "Yeni kaynak paylaştı",
      detail: `${resource.category} · ${resource.scope === "GLOBAL" ? "Tüm Kampüsler" : "Yerel"} · ${shorten(resource.title)}`,
      universityName: campusName(resource.university),
      occurredAt: resource.createdAt.toISOString(),
      href: managementHref(resource.university, "platform-hareketleri"),
    })),
    ...events.flatMap((event) => {
      const actorId = event.createdBy?.id ?? null;
      const actorName = event.createdBy?.name ||
        (event.originType === "OFFICIAL_IMPORT" ? "Resmî etkinlik kaynağı" : "Kampüsüm yönetimi");
      const universityName = campusName(event.university);
      const created: AdminActivityItem = {
        id: `event-created:${event.id}`,
        kind: "EVENT_CREATED",
        actorId,
        actorName,
        title: "Yeni etkinlik yayınladı",
        detail: shorten(event.title),
        universityName,
        occurredAt: event.createdAt.toISOString(),
        href: managementHref(event.university, "resmi-etkinlikler"),
      };
      if (!event.cancelledAt) return [created];
      return [
        created,
        {
          id: `event-cancelled:${event.id}`,
          kind: "EVENT_CANCELLED" as const,
          actorId,
          actorName,
          title: "Etkinliği iptal etti",
          detail: shorten(event.title),
          universityName,
          occurredAt: event.cancelledAt.toISOString(),
          href: managementHref(event.university, "resmi-etkinlikler"),
        },
      ];
    }),
    ...communities.map((community) => ({
      id: `community-created:${community.id}`,
      kind: "COMMUNITY_CREATED" as const,
      actorId: community.createdBy?.id ?? null,
      actorName: community.createdBy?.name || "Kampüsüm yönetimi",
      title: "Yeni topluluk oluşturdu",
      detail: `${community.category} · ${shorten(community.name)}`,
      universityName: campusName(community.university),
      occurredAt: community.createdAt.toISOString(),
      href: managementHref(community.university, "platform-hareketleri"),
    })),
    ...moderationActions.map((action) => ({
      id: `moderation:${action.id}`,
      kind: "MODERATION_ACTION" as const,
      actorId: action.moderator.id,
      actorName: action.moderator.name || "Kampüs moderatörü",
      title: moderationActionLabels[action.action],
      detail: `${action.subjectType}${action.notes ? ` · ${shorten(action.notes)}` : ""}`,
      universityName: action.university.name,
      occurredAt: action.createdAt.toISOString(),
      href: managementHref(action.university, "kullanici-bildirimleri"),
    })),
  ];

  items.sort(
    (left, right) =>
      new Date(right.occurredAt).getTime() - new Date(left.occurredAt).getTime(),
  );

  return {
    items: items.slice(0, FEED_LIMIT),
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
