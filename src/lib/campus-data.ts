import "server-only";

import { getDemoState } from "@/lib/demo-store";
import {
  campusEvents,
  communities,
  resourceItems,
  scheduleEntries,
  type CampusEvent,
  type Community,
  type FeedPost,
  type ResourceItem,
  type ScheduleEntry,
} from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { getCurrentViewer } from "@/lib/viewer";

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

export async function getFeedPageData(): Promise<{
  posts: FeedPost[];
  likedPostIds: string[];
  savedPostIds: string[];
}> {
  const viewer = await getCurrentViewer();
  if (!viewer || viewer.id === "demo-student" || !hasDatabaseConfig()) {
    const state = await getDemoState();
    return {
      posts: state.posts,
      likedPostIds: state.likedPostIds,
      savedPostIds: state.savedPostIds,
    };
  }

  const prisma = getPrisma();
  const [posts, likes, saves] = await Promise.all([
    prisma.post.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        type: true,
        content: true,
        imageUrl: true,
        tags: true,
        likeCount: true,
        replyCount: true,
        createdAt: true,
        author: {
          select: { name: true, department: true, graduationYear: true },
        },
      },
    }),
    prisma.postLike.findMany({ where: { userId: viewer.id }, select: { postId: true } }),
    prisma.postBookmark.findMany({ where: { userId: viewer.id }, select: { postId: true } }),
  ]);

  return {
    posts: posts.map((post) => {
      const author = post.author.name || "Kampüsüm öğrencisi";
      const role = [post.author.department, post.author.graduationYear ? `${post.author.graduationYear} mezunu` : null]
        .filter(Boolean)
        .join(" · ");
      return {
        id: post.id,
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
      };
    }),
    likedPostIds: likes.map((item) => item.postId),
    savedPostIds: saves.map((item) => item.postId),
  };
}

export async function getEventsPageData(): Promise<{
  events: CampusEvent[];
  rsvpIds: string[];
}> {
  const viewer = await getCurrentViewer();
  if (!viewer || viewer.id === "demo-student" || !hasDatabaseConfig()) {
    const state = await getDemoState();
    return { events: campusEvents, rsvpIds: state.eventRsvpIds };
  }

  const prisma = getPrisma();
  const [events, rsvps] = await Promise.all([
    prisma.event.findMany({
      where: { startsAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      orderBy: { startsAt: "asc" },
      take: 50,
      include: { _count: { select: { attendees: true } } },
    }),
    prisma.eventRsvp.findMany({ where: { userId: viewer.id }, select: { eventId: true } }),
  ]);

  return {
    events: events.map((event) => ({
      id: event.id,
      day: new Intl.DateTimeFormat("tr-TR", { day: "2-digit" }).format(event.startsAt),
      month: new Intl.DateTimeFormat("tr-TR", { month: "short" })
        .format(event.startsAt)
        .replace(".", "")
        .toLocaleUpperCase("tr-TR"),
      title: event.title,
      organizer: event.organizer,
      time: new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(event.startsAt),
      location: event.location,
      category: event.category,
      attendeeCount: event._count.attendees,
      capacity: event.capacity || Math.max(100, event._count.attendees),
      accent: safeAccent(event.coverColor),
    })),
    rsvpIds: rsvps.map((item) => item.eventId),
  };
}

export async function getCommunitiesPageData(): Promise<{
  communities: Community[];
  joinedIds: string[];
}> {
  const viewer = await getCurrentViewer();
  if (!viewer || viewer.id === "demo-student" || !hasDatabaseConfig()) {
    const state = await getDemoState();
    return { communities, joinedIds: state.communityIds };
  }

  const prisma = getPrisma();
  const [items, memberships] = await Promise.all([
    prisma.community.findMany({ orderBy: { memberCount: "desc" }, take: 100 }),
    prisma.communityMember.findMany({ where: { userId: viewer.id }, select: { communityId: true } }),
  ]);

  return {
    communities: items.map((community) => ({
      id: community.id,
      name: community.name,
      description: community.description,
      category: community.category,
      members: community.memberCount,
      accent: safeAccent(community.coverColor),
      initials: initials(community.name),
    })),
    joinedIds: memberships.map((item) => item.communityId),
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

export async function getResourcesPageData(): Promise<{
  resources: ResourceItem[];
  savedIds: string[];
}> {
  const viewer = await getCurrentViewer();
  if (!viewer || viewer.id === "demo-student" || !hasDatabaseConfig()) {
    const state = await getDemoState();
    return { resources: state.resources.length ? state.resources : resourceItems, savedIds: state.resourceBookmarkIds };
  }

  const prisma = getPrisma();
  const [items, bookmarks] = await Promise.all([
    prisma.resource.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { owner: { select: { name: true } } },
    }),
    prisma.bookmark.findMany({ where: { userId: viewer.id }, select: { resourceId: true } }),
  ]);

  return {
    resources: items.map((resource) => ({
      id: resource.id,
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
    })),
    savedIds: bookmarks.map((item) => item.resourceId),
  };
}

export async function getScheduleEntries(): Promise<ScheduleEntry[]> {
  const viewer = await getCurrentViewer();
  if (!viewer || viewer.id === "demo-student" || !hasDatabaseConfig()) return scheduleEntries;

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
    time: new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(item.startsAt),
    endTime: new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(item.endsAt),
    title: item.title,
    code: item.code || undefined,
    location: item.location,
    kind: kindLabels[item.kind] || "Ders",
    accent: (["blue", "mint", "saffron", "coral"].includes(item.accent) ? item.accent : "blue") as ScheduleEntry["accent"],
    current: index === 0,
  }));
}
