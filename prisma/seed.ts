import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { globalStarterPosts, globalStarterResources, SYSTEM_EDITOR_USER_ID } from "../src/data/global-starter-content";
import { officialLinksForUniversity } from "../src/data/university-links";
import { universityCatalog } from "../src/data/universities";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePostgresConnectionString, postgresSchemaFromConnectionString } from "../src/lib/database-url";
import { universityDetails } from "../src/lib/universities";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to seed the database.");

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: normalizePostgresConnectionString(connectionString) },
    { schema: postgresSchemaFromConnectionString(connectionString) },
  ),
});

const featuredUniversityExternalIds = [
  102738,
  105322,
  108163,
  109290,
  113082,
  115069,
  119094,
  122571,
  124902,
  126982,
  133520,
] as const;

async function seedGlobalContent() {
  await prisma.$transaction(async (tx) => {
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
          status: "ACTIVE",
        },
        update: {
          type: post.type,
          content: post.content,
          tags: [...post.tags],
          sourceName: post.sourceName,
          sourceUrl: post.sourceUrl,
          universityId: null,
          scope: "GLOBAL",
          status: "ACTIVE",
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
          status: "ACTIVE",
          rightsConfirmedAt: new Date(),
        },
        update: {
          title: resource.title,
          description: resource.description,
          url: resource.url,
          tags: [...resource.tags],
          sourceName: resource.sourceName,
          universityId: null,
          scope: "GLOBAL",
          category: "LINK",
          status: "ACTIVE",
        },
      });
    }
  });
}

async function seedFeaturedUniversityLinks() {
  const universities = await prisma.university.findMany({
    where: { externalId: { in: [...featuredUniversityExternalIds] } },
    select: { id: true, externalId: true },
  });
  if (universities.length !== featuredUniversityExternalIds.length) {
    throw new Error("Featured universities are missing from the university catalog seed.");
  }

  const verifiedAt = new Date();
  for (const university of universities) {
    for (const link of officialLinksForUniversity(university.externalId)) {
      await prisma.universityLink.upsert({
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
          lastCheckedAt: verifiedAt,
        },
        update: {
          title: link.title,
          sourceName: link.sourceName,
          sourceVerifiedAt: verifiedAt,
          lastCheckedAt: verifiedAt,
          disabledAt: null,
        },
      });
    }
  }
}

async function seedOfficialEventSources() {
  const university = await prisma.university.findUnique({
    where: { externalId: 124902 },
    select: { id: true },
  });
  if (!university) throw new Error("SDU is missing from the university catalog seed.");

  const feedUrl = "https://w3.sdu.edu.tr/Etkinlik/GetEtkinliklerAsync";
  await prisma.eventSource.upsert({
    where: { universityId_feedUrl: { universityId: university.id, feedUrl } },
    create: {
      universityId: university.id,
      name: "SDÜ Resmî Etkinlikleri",
      feedUrl,
      kind: "SDU_JSON",
      fetchIntervalMinutes: 360,
    },
    update: {
      name: "SDÜ Resmî Etkinlikleri",
      kind: "SDU_JSON",
      fetchIntervalMinutes: 360,
    },
  });
}

async function main() {
  for (const catalogItem of universityCatalog) {
    const university = universityDetails(catalogItem);
    await prisma.university.upsert({
      where: { externalId: university.externalId },
      create: university,
      update: {
        name: university.name,
        slug: university.slug,
        location: university.location,
        isActive: true,
      },
    });
  }

  await seedGlobalContent();
  await seedFeaturedUniversityLinks();
  await seedOfficialEventSources();

  console.info(
    `Seed complete: ${universityCatalog.length} universities, ${globalStarterResources.length} global guides, ${featuredUniversityExternalIds.length} featured university link sets, 1 official event source.`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
