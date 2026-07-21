import "server-only";

import { getDemoState } from "@/lib/demo-store";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { getHybridPostPage } from "@/lib/hybrid-content";
import {
  campusEvents,
  communities,
  resourceItems,
  scheduleEntries,
  type CampusEvent,
  type CampusNotification,
  type Community,
  type FeedPost,
  type ResourceItem,
  type ScheduleEntry,
} from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { getCampusExperienceViewer } from "@/lib/viewer";

type Accent = "blue" | "mint" | "saffron" | "coral" | "violet";

function safeAccent(value: string): Accent {
  return ["blue", "mint", "saffron", "coral", "violet"].includes(value)
    ? (value as Accent)
    : "blue";
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

function relativeTime(date: Date): string {
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (minutes < 1) return "Şimdi";
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} sa önce`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} gün önce`;
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(date);
}

function postKind(type: string): FeedPost["kind"] {
  if (type === "QUESTION") return "Soru";
  if (type === "RESOURCE") return "Kaynak";
  if (type === "ANNOUNCEMENT") return "Duyuru";
  return undefined;
}

function postTone(type: string): FeedPost["tone"] {
  if (type === "QUESTION") return "saffron";
  if (type === "RESOURCE") return "mint";
  if (type === "ANNOUNCEMENT") return "blue";
  return "violet";
}

function campusRoleLabel(
  campusRole: "STUDENT" | "GRADUATE" | "STAFF",
  graduationYear: number | null,
  membershipStatus: "SELF_DECLARED" | "ACADEMIC_EMAIL_VERIFIED" | "INSTITUTION_VERIFIED",
): string | null {
  const label = campusRole === "STAFF"
    ? "Akademik / idari personel"
    : !graduationYear
      ? campusRole === "GRADUATE" ? "Mezun" : "Öğrenci"
      : campusRole === "GRADUATE"
    ? `${graduationYear} mezunu`
    : `${graduationYear} hedef mezuniyet`;
  return membershipStatus === "SELF_DECLARED" ? `${label} beyanı` : label;
}

export async function getFeedPageData(options: { cursor?: string; limit?: number } = {}): Promise<{
  posts: FeedPost[];
  likedPostIds: string[];
  savedPostIds: string[];
  nextCursor: string | null;
}> {
  const viewer = await getCampusExperienceViewer();
  if (viewer?.id === "demo-student" || (viewer && !hasDatabaseConfig())) {
    const state = await getDemoState();
    return {
      posts: state.posts,
      likedPostIds: state.likedPostIds,
      savedPostIds: state.savedPostIds,
      nextCursor: null,
    };
  }
  if (!viewer?.university || !viewer.onboardingCompleted) {
    return { posts: [], likedPostIds: [], savedPostIds: [], nextCursor: null };
  }

  const prisma = getPrisma();
  const blocks = await prisma.userBlock.findMany({
    where: { OR: [{ blockerId: viewer.id }, { blockedId: viewer.id }] },
    select: { blockerId: true, blockedId: true },
  });
  const hiddenUserIds = blocks.map((block) =>
    block.blockerId === viewer.id ? block.blockedId : block.blockerId,
  );
  const { items: posts, nextCursor } = await getHybridPostPage({ id: viewer.id, university: { id: viewer.university.id } }, {
    limit: options.limit || 20,
    cursor: options.cursor,
    hiddenAuthorIds: hiddenUserIds,
  });
  const postIds = posts.map((post) => post.id);
  const [likes, saves] = await Promise.all([
    prisma.postLike.findMany({ where: { userId: viewer.id, postId: { in: postIds } }, select: { postId: true } }),
    prisma.postBookmark.findMany({ where: { userId: viewer.id, postId: { in: postIds } }, select: { postId: true } }),
  ]);

  return {
    posts: posts.map((post) => {
      const author = post.author.name || "Kampüsüm öğrencisi";
      const role = post.scope === "GLOBAL"
        ? `Tüm Kampüsler · ${post.sourceName || "Kampüsüm Ekibi"}`
        : [
            post.author.department,
            campusRoleLabel(post.author.campusRole, post.author.graduationYear, post.author.campusMembershipStatus),
          ]
            .filter(Boolean)
            .join(" · ");
      return {
        id: post.id,
        authorId: post.author.id,
        author,
        initials: initials(author) || "KÖ",
        role: role || "Öğrenci",
        time: relativeTime(post.createdAt),
        content: post.content,
        tags: post.tags,
        likes: post.likeCount,
        replies: post.replyCount,
        tone: postTone(post.type),
        kind: postKind(post.type),
        imageUrl: post.imageUrl || undefined,
        canManage: post.author.id === viewer.id,
        membershipStatus: post.author.campusMembershipStatus,
        scope: post.scope,
      };
    }),
    likedPostIds: likes.map((item) => item.postId),
    savedPostIds: saves.map((item) => item.postId),
    nextCursor,
  };
}

export async function getEventsPageData(): Promise<{
  events: CampusEvent[];
  rsvpIds: string[];
}> {
  const viewer = await getCampusExperienceViewer();
  if (viewer?.id === "demo-student" || (viewer && !hasDatabaseConfig())) {
    const state = await getDemoState();
    return { events: campusEvents, rsvpIds: state.eventRsvpIds };
  }
  if (!viewer?.university || !viewer.onboardingCompleted) {
    return { events: [], rsvpIds: [] };
  }

  const prisma = getPrisma();
  const [events, rsvps] = await Promise.all([
    prisma.event.findMany({
      where: {
        AND: [
          {
            OR: [
              { scope: "LOCAL", universityId: viewer.university.id },
              { scope: "GLOBAL", universityId: null },
            ],
          },
          {
            OR: [
              { endsAt: { gte: new Date() } },
              { endsAt: null, startsAt: { gte: new Date() } },
            ],
          },
        ],
        status: "ACTIVE",
        publicationStatus: "PUBLISHED",
        cancelledAt: null,
      },
      orderBy: { startsAt: "asc" },
      take: 50,
      include: { _count: { select: { attendees: true } } },
    }),
    prisma.eventRsvp.findMany({ where: { userId: viewer.id }, select: { eventId: true } }),
  ]);

  return {
    events: events.map((event) => ({
      id: event.id,
      createdById: event.createdById || undefined,
      day: new Intl.DateTimeFormat("tr-TR", { day: "2-digit", timeZone: "Europe/Istanbul" }).format(event.startsAt),
      month: new Intl.DateTimeFormat("tr-TR", { month: "short", timeZone: "Europe/Istanbul" })
        .format(event.startsAt)
        .replace(".", "")
        .toLocaleUpperCase("tr-TR"),
      title: event.title,
      organizer: event.organizer,
      time: new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(event.startsAt),
      location: event.location,
      category: event.category,
      attendeeCount: event._count.attendees,
      capacity: event.capacity,
      accent: safeAccent(event.coverColor),
      description: event.description,
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt?.toISOString() || null,
      cancelled: Boolean(event.cancelledAt),
      canManage: event.createdById === viewer.id,
      scope: event.scope,
    })),
    rsvpIds: rsvps.map((item) => item.eventId),
  };
}

export async function getCommunitiesPageData(options: { cursor?: string; limit?: number } = {}): Promise<{
  communities: Community[];
  joinedIds: string[];
  nextCursor: string | null;
}> {
  const viewer = await getCampusExperienceViewer();
  if (viewer?.id === "demo-student" || (viewer && !hasDatabaseConfig())) {
    const state = await getDemoState();
    return { communities, joinedIds: state.communityIds, nextCursor: null };
  }
  if (!viewer?.university || !viewer.onboardingCompleted) {
    return { communities: [], joinedIds: [], nextCursor: null };
  }

  const prisma = getPrisma();
  const limit = Math.min(Math.max(options.limit || 24, 1), 50);
  const rows = await prisma.community.findMany({
    where: { universityId: viewer.university.id, status: "ACTIVE" },
    orderBy: [{ memberCount: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
  });
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const memberships = await prisma.communityMember.findMany({
    where: { userId: viewer.id, communityId: { in: items.map((item) => item.id) } },
    select: { communityId: true },
  });

  return {
    communities: items.map((community) => ({
      id: community.id,
      createdById: community.createdById || undefined,
      name: community.name,
      description: community.description,
      category: community.category,
      members: community.memberCount,
      accent: safeAccent(community.coverColor),
      initials: initials(community.name),
      canManage: community.createdById === viewer.id,
    })),
    joinedIds: memberships.map((item) => item.communityId),
    nextCursor: hasMore ? items.at(-1)?.id || null : null,
  };
}

const categoryLabels: Record<string, ResourceItem["category"]> = {
  NOTE: "Ders notu",
  SLIDE: "Sunum",
  EXAM: "Çıkmış soru",
  LINK: "Bağlantı",
  BOOK: "Bağlantı",
  OTHER: "Bağlantı",
};

function fileLabel(fileName: string | null, fileSize: number | null): string {
  if (!fileName) return "Bağlantı";
  const extension = fileName.split(".").pop()?.toLocaleUpperCase("tr-TR") || "DOSYA";
  if (!fileSize) return extension;
  const size = fileSize >= 1024 * 1024
    ? `${(fileSize / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(fileSize / 1024))} KB`;
  return `${extension} · ${size}`;
}

export async function getResourcesPageData(options: { cursor?: string; limit?: number } = {}): Promise<{
  resources: ResourceItem[];
  savedIds: string[];
  nextCursor: string | null;
}> {
  const viewer = await getCampusExperienceViewer();
  if (viewer?.id === "demo-student" || (viewer && !hasDatabaseConfig())) {
    const state = await getDemoState();
    return { resources: state.resources.length ? state.resources : resourceItems, savedIds: state.resourceBookmarkIds, nextCursor: null };
  }
  if (!viewer?.university || !viewer.onboardingCompleted) {
    return { resources: [], savedIds: [], nextCursor: null };
  }

  const prisma = getPrisma();
  const limit = Math.min(Math.max(options.limit || 24, 1), 50);
  const rows = await prisma.resource.findMany({
      where: {
        status: "ACTIVE",
        OR: [
          { scope: "LOCAL", universityId: viewer.university.id },
          { scope: "GLOBAL", universityId: null },
        ],
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
      include: { owner: { select: { name: true } } },
    });
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: viewer.id, resourceId: { in: items.map((item) => item.id) } },
    select: { resourceId: true },
  });

  return {
    resources: items.map((resource) => ({
      id: resource.id,
      ownerId: resource.ownerId,
      title: resource.title,
      description: resource.description || "",
      courseCode: resource.courseCode || "GENEL",
      category: categoryLabels[resource.category] || "Bağlantı",
      author: resource.owner.name || "Kampüsüm öğrencisi",
      time: relativeTime(resource.createdAt),
      fileType: fileLabel(resource.fileName, resource.fileSize),
      downloads: resource.downloadCount,
      tags: resource.tags,
      url: resource.fileUrl || resource.url || undefined,
      rawCategory: resource.category,
      canManage: resource.ownerId === viewer.id,
      scope: resource.scope,
    })),
    savedIds: bookmarks.map((item) => item.resourceId),
    nextCursor: hasMore ? items.at(-1)?.id || null : null,
  };
}

export async function getCampusStarterPresence(): Promise<{
  hasCommunities: boolean;
  hasResources: boolean;
}> {
  const viewer = await getCampusExperienceViewer();
  if (viewer?.id === "demo-student" || (viewer && !hasDatabaseConfig())) {
    const state = await getDemoState();
    return {
      hasCommunities: communities.length > 0,
      hasResources: (state.resources.length ? state.resources : resourceItems).length > 0,
    };
  }
  if (!viewer?.university || !viewer.onboardingCompleted) {
    return { hasCommunities: false, hasResources: false };
  }

  const prisma = getPrisma();
  const [communityCount, resourceCount] = await Promise.all([
    prisma.community.count({
      where: { status: "ACTIVE", universityId: viewer.university.id },
    }),
    prisma.resource.count({
      where: { universityId: viewer.university.id, status: "ACTIVE" },
    }),
  ]);

  return {
    hasCommunities: communityCount > 0,
    hasResources: resourceCount > 0,
  };
}

export async function getScheduleEntries(): Promise<ScheduleEntry[]> {
  const viewer = await getCampusExperienceViewer();
  if (viewer?.id === "demo-student" || (viewer && !hasDatabaseConfig())) return scheduleEntries;
  if (!viewer?.onboardingCompleted) return [];

  const items = await getPrisma().scheduleItem.findMany({
    where: { userId: viewer.id, endsAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    orderBy: { startsAt: "asc" },
    take: 8,
  });
  const kindLabels: Record<string, ScheduleEntry["kind"]> = {
    CLASS: "Ders",
    LAB: "Laboratuvar",
    EVENT: "Etkinlik",
    DEADLINE: "Teslim",
  };

  return items.map((item, index) => ({
    id: item.id,
    time: new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(item.startsAt),
    endTime: new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(item.endsAt),
    title: item.title,
    code: item.code || undefined,
    location: item.location,
    kind: kindLabels[item.kind] || "Ders",
    accent: (["blue", "mint", "saffron", "coral"].includes(item.accent) ? item.accent : "blue") as ScheduleEntry["accent"],
    current: index === 0,
  }));
}

export interface CampusSearchData {
  people: Array<{ id: string; label: string; detail: string; href: string }>;
  resources: Array<{ id: string; label: string; detail: string; href: string }>;
  events: Array<{ id: string; label: string; detail: string; href: string }>;
  communities: Array<{ id: string; label: string; detail: string; href: string }>;
}

export async function getCampusSearchData(): Promise<CampusSearchData> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted || !hasDatabaseConfig() || viewer.id === "demo-student") {
    if (viewer?.id === "demo-student") {
      return {
        people: [
          { id: "demo-ece-akin", label: "Ece Akın", detail: "Bilgisayar Mühendisliği · Yapay zekâ", href: "/ogrenciler/demo-ece-akin" },
          { id: "demo-mert-kaya", label: "Mert Kaya", detail: "Elektrik-Elektronik Mühendisliği · Robotik", href: "/ogrenciler/demo-mert-kaya" },
          { id: "demo-arda-demir", label: "Arda Demir", detail: "Bilgisayar Mühendisliği · UI/UX", href: "/ogrenciler/demo-arda-demir" },
        ],
        resources: resourceItems.slice(0, 8).map((item) => ({ id: item.id, label: item.title, detail: `${item.courseCode} · ${item.category}`, href: "/kaynaklar" })),
        events: campusEvents.slice(0, 8).map((item) => ({ id: item.id, label: item.title, detail: `${item.day} ${item.month} · ${item.location}`, href: "/etkinlikler" })),
        communities: communities.slice(0, 8).map((item) => ({ id: item.id, label: item.name, detail: `${item.category} · ${item.members} üye`, href: "/topluluklar" })),
      };
    }
    return { people: [], resources: [], events: [], communities: [] };
  }

  const prisma = getPrisma();
  const [people, resources, events, campusCommunities] = await Promise.all([
    prisma.user.findMany({
      where: {
        id: { not: viewer.id },
        role: { not: "ADMIN" },
        universityId: viewer.university.id,
        accountStatus: "ACTIVE",
        onboardingCompletedAt: { not: null },
        blocksCreated: { none: { blockedId: viewer.id } },
        blocksReceived: { none: { blockerId: viewer.id } },
      },
      orderBy: { name: "asc" },
      take: 20,
      select: { id: true, name: true, department: true, headline: true },
    }),
    prisma.resource.findMany({
      where: { status: "ACTIVE", ...visibleContentScopeWhere(viewer.university.id) },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, title: true, courseCode: true, category: true },
    }),
    prisma.event.findMany({
      where: {
        ...visibleContentScopeWhere(viewer.university.id),
        status: "ACTIVE",
        cancelledAt: null,
        startsAt: { gte: new Date() },
      },
      orderBy: { startsAt: "asc" },
      take: 12,
      select: { id: true, title: true, location: true, startsAt: true },
    }),
    prisma.community.findMany({
      where: { universityId: viewer.university.id, status: "ACTIVE" },
      orderBy: { memberCount: "desc" },
      take: 12,
      select: { id: true, name: true, category: true, memberCount: true },
    }),
  ]);

  return {
    people: people.map((item) => ({
      id: item.id,
      label: item.name || "Kampüs kullanıcısı",
      detail: item.department || item.headline || "Kampüs profili",
      href: `/ogrenciler/${encodeURIComponent(item.id)}`,
    })),
    resources: resources.map((item) => ({
      id: item.id,
      label: item.title,
      detail: `${item.courseCode || "GENEL"} · ${categoryLabels[item.category] || "Bağlantı"}`,
      href: `/kaynaklar#resource-${encodeURIComponent(item.id)}`,
    })),
    events: events.map((item) => ({
      id: item.id,
      label: item.title,
      detail: `${new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" }).format(item.startsAt)} · ${item.location}`,
      href: `/etkinlikler#event-${encodeURIComponent(item.id)}`,
    })),
    communities: campusCommunities.map((item) => ({
      id: item.id,
      label: item.name,
      detail: `${item.category} · ${item.memberCount} üye`,
      href: `/topluluklar#community-${encodeURIComponent(item.id)}`,
    })),
  };
}

export async function getNotificationData(): Promise<{
  items: CampusNotification[];
  unreadCount: number;
}> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted || !hasDatabaseConfig() || viewer.id === "demo-student") {
    return { items: [], unreadCount: 0 };
  }

  const prisma = getPrisma();
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: viewer.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        href: true,
        readAt: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({ where: { userId: viewer.id, readAt: null } }),
  ]);

  return {
    items: items.map((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      body: item.body,
      href: item.href || undefined,
      read: Boolean(item.readAt),
      time: relativeTime(item.createdAt),
    })),
    unreadCount,
  };
}

export async function getProfileStats(): Promise<{
  resourceCount: number;
  communityCount: number;
  downloadCount: number;
  postCount: number;
}> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted || !hasDatabaseConfig() || viewer.id === "demo-student") {
    return viewer?.id === "demo-student"
      ? { resourceCount: 12, communityCount: 5, downloadCount: 248, postCount: 8 }
      : { resourceCount: 0, communityCount: 0, downloadCount: 0, postCount: 0 };
  }

  const prisma = getPrisma();
  const [resourceCount, communityCount, postCount, downloadAggregate] = await Promise.all([
    prisma.resource.count({ where: { ownerId: viewer.id, universityId: viewer.university.id, status: "ACTIVE" } }),
    prisma.communityMember.count({
      where: { userId: viewer.id, community: { universityId: viewer.university.id } },
    }),
    prisma.post.count({ where: { authorId: viewer.id, universityId: viewer.university.id, status: "ACTIVE" } }),
    prisma.resource.aggregate({
      where: { ownerId: viewer.id, universityId: viewer.university.id, status: "ACTIVE" },
      _sum: { downloadCount: true },
    }),
  ]);

  return {
    resourceCount,
    communityCount,
    postCount,
    downloadCount: downloadAggregate._sum.downloadCount || 0,
  };
}

export interface BlockedCampusUser {
  id: string;
  name: string;
  image?: string;
  department: string;
}

export async function getBlockedUsers(): Promise<BlockedCampusUser[]> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted || !hasDatabaseConfig() || viewer.id === "demo-student") {
    return [];
  }

  const blocks = await getPrisma().userBlock.findMany({
    where: { blockerId: viewer.id },
    orderBy: { createdAt: "desc" },
    select: {
      blocked: {
        select: { id: true, name: true, image: true, department: true },
      },
    },
  });

  return blocks.map(({ blocked }) => ({
    id: blocked.id,
    name: blocked.name || "Kampüs kullanıcısı",
    image: blocked.image || undefined,
    department: blocked.department || "Bölüm bilgisi yok",
  }));
}
