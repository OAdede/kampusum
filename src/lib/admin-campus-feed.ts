import "server-only";

import type { CampusAdminViewer } from "@/lib/access-control";
import type { FeedPost } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

const PAGE_SIZE = 20;

export interface AdminCampusFeedPreview {
  university: {
    id: string;
    name: string;
    location: string | null;
  };
  posts: FeedPost[];
  nextCursor: string | null;
  localPostCount: number;
  globalPostCount: number;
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
): string {
  if (campusRole === "STAFF") return "Akademik / idari personel";
  if (!graduationYear) return campusRole === "GRADUATE" ? "Mezun" : "Öğrenci";
  return campusRole === "GRADUATE"
    ? `${graduationYear} mezunu`
    : `${graduationYear} hedef mezuniyet`;
}

export async function getAdminCampusFeedPreview(
  viewer: CampusAdminViewer,
  universityId: string,
  cursor?: string,
): Promise<AdminCampusFeedPreview | null> {
  if (
    viewer.systemRole !== "ADMIN" ||
    viewer.accountStatus !== "ACTIVE" ||
    viewer.id === "demo-student" ||
    !hasDatabaseConfig()
  ) {
    return null;
  }

  const prisma = getPrisma();
  const university = await prisma.university.findFirst({
    where: { id: universityId, isActive: true },
    select: { id: true, name: true, location: true },
  });
  if (!university) return null;

  const visibleWhere = {
    status: "ACTIVE" as const,
    OR: [
      { scope: "LOCAL" as const, universityId: university.id },
      { scope: "GLOBAL" as const, universityId: null },
    ],
  };
  const validCursor = cursor
    ? await prisma.post.findFirst({
        where: { ...visibleWhere, id: cursor },
        select: { id: true },
      })
    : null;

  const [rows, localPostCount, globalPostCount] = await Promise.all([
    prisma.post.findMany({
      where: visibleWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE + 1,
      ...(validCursor ? { cursor: { id: validCursor.id }, skip: 1 } : {}),
      select: {
        id: true,
        type: true,
        scope: true,
        sourceName: true,
        content: true,
        imageUrl: true,
        tags: true,
        likeCount: true,
        replyCount: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            name: true,
            department: true,
            graduationYear: true,
            campusRole: true,
            campusMembershipStatus: true,
          },
        },
      },
    }),
    prisma.post.count({
      where: { status: "ACTIVE", scope: "LOCAL", universityId: university.id },
    }),
    prisma.post.count({
      where: { status: "ACTIVE", scope: "GLOBAL", universityId: null },
    }),
  ]);

  const hasMore = rows.length > PAGE_SIZE;
  const visibleRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;

  return {
    university,
    posts: visibleRows.map((post) => {
      const author = post.author.name || "Kampüsüm öğrencisi";
      const role = post.scope === "GLOBAL"
        ? `Tüm Kampüsler · ${post.sourceName || "Kampüsüm Ekibi"}`
        : [
            post.author.department,
            campusRoleLabel(post.author.campusRole, post.author.graduationYear),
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
        canManage: false,
        membershipStatus: post.author.campusMembershipStatus,
        scope: post.scope,
      };
    }),
    nextCursor: hasMore ? visibleRows.at(-1)?.id || null : null,
    localPostCount,
    globalPostCount,
  };
}
