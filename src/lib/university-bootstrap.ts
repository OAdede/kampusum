import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { globalStarterPosts, globalStarterResources, SYSTEM_EDITOR_USER_ID } from "@/data/global-starter-content";
import { officialLinksForUniversity } from "@/data/university-links";
import { getPrisma } from "@/lib/prisma";

export const UNIVERSITY_BOOTSTRAP_VERSION = 1;

type BootstrapUniversity = {
  id: string;
  externalId: number | null;
};

async function ensureGlobalStarterContent(tx: Prisma.TransactionClient): Promise<void> {
  const editor = await tx.user.upsert({
    where: { id: SYSTEM_EDITOR_USER_ID },
    create: {
      id: SYSTEM_EDITOR_USER_ID,
      name: "Kampüsüm Ekibi",
      email: "system@kampusum.local",
      role: "ADMIN",
      headline: "Kampüsüm resmî içerik ekibi",
    },
    update: {
      name: "Kampüsüm Ekibi",
      role: "ADMIN",
      accountStatus: "ACTIVE",
      deletedAt: null,
    },
    select: { id: true },
  });

  for (const post of globalStarterPosts) {
    await tx.post.upsert({
      where: { sourceKey: post.sourceKey },
      create: {
        sourceKey: post.sourceKey,
        type: post.type,
        content: post.content,
        tags: [...post.tags],
        sourceName: post.sourceName,
        sourceUrl: post.sourceUrl,
        authorId: editor.id,
        universityId: null,
        scope: "GLOBAL",
      },
      update: {
        type: post.type,
        content: post.content,
        tags: [...post.tags],
        sourceName: post.sourceName,
        sourceUrl: post.sourceUrl,
        status: "ACTIVE",
        scope: "GLOBAL",
        universityId: null,
      },
    });
  }

  for (const resource of globalStarterResources) {
    await tx.resource.upsert({
      where: { sourceKey: resource.sourceKey },
      create: {
        sourceKey: resource.sourceKey,
        title: resource.title,
        description: resource.description,
        url: resource.url,
        tags: [...resource.tags],
        sourceName: resource.sourceName,
        ownerId: editor.id,
        universityId: null,
        scope: "GLOBAL",
        category: "LINK",
        rightsConfirmedAt: new Date(),
      },
      update: {
        title: resource.title,
        description: resource.description,
        url: resource.url,
        tags: [...resource.tags],
        sourceName: resource.sourceName,
        status: "ACTIVE",
        scope: "GLOBAL",
        universityId: null,
      },
    });
  }
}

export async function bootstrapUniversity(
  tx: Prisma.TransactionClient,
  university: BootstrapUniversity,
): Promise<void> {
  if (
    await tx.university.findFirst({
      where: {
        id: university.id,
        bootstrapStatus: "READY",
        bootstrapVersion: { gte: UNIVERSITY_BOOTSTRAP_VERSION },
      },
      select: { id: true },
    })
  ) {
    await ensureGlobalStarterContent(tx);
    return;
  }

  const verifiedAt = new Date();
  for (const link of officialLinksForUniversity(university.externalId)) {
    await tx.universityLink.upsert({
      where: {
        universityId_type_url: {
          universityId: university.id,
          type: link.type,
          url: link.url,
        },
      },
      create: {
        universityId: university.id,
        ...link,
        sourceVerifiedAt: verifiedAt,
      },
      update: {
        title: link.title,
        sourceName: link.sourceName,
        sourceVerifiedAt: verifiedAt,
        disabledAt: null,
      },
    });
  }

  await ensureGlobalStarterContent(tx);
  await tx.university.update({
    where: { id: university.id },
    data: {
      bootstrapStatus: "READY",
      bootstrapVersion: UNIVERSITY_BOOTSTRAP_VERSION,
      bootstrappedAt: verifiedAt,
    },
  });
}

export async function bootstrapUniversityById(universityId: string): Promise<void> {
  const prisma = getPrisma();
  await prisma.$transaction(async (tx) => {
    const university = await tx.university.findUnique({
      where: { id: universityId },
      select: { id: true, externalId: true },
    });
    if (!university) throw new Error("University not found for bootstrap.");
    await bootstrapUniversity(tx, university);
  });
}
