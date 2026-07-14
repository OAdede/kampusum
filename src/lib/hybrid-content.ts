import "server-only";

import { getPrisma } from "@/lib/prisma";

type HybridPostPageOptions = {
  cursor?: string;
  limit?: number;
  hiddenAuthorIds?: string[];
};

const hybridPostSelect = {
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
} as const;

export async function getHybridPostPage(
  viewer: { id: string; university: { id: string } },
  options: HybridPostPageOptions = {},
) {
  const limit = Math.min(Math.max(options.limit || 20, 1), 50);
  const rows = await getPrisma().post.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { scope: "LOCAL", universityId: viewer.university.id },
        { scope: "GLOBAL", universityId: null },
      ],
      ...(options.hiddenAuthorIds?.length
        ? { authorId: { notIn: options.hiddenAuthorIds } }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    select: hybridPostSelect,
  });

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasMore ? items.at(-1)?.id || null : null,
  };
}
