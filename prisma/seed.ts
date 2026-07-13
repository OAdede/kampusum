import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizeDatabaseUrl } from "../src/lib/database-url";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to seed the database.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: normalizeDatabaseUrl(connectionString) }),
});

const systemUserId = "kampusum-system";

async function main() {
  await prisma.user.upsert({
    where: { id: systemUserId },
    create: {
      id: systemUserId,
      name: "Kampüsüm Ekibi",
      email: "duyuru@kampusum.local",
      headline: "Kampüs duyuruları ve öğrenci kaynakları",
      department: "Kampüs Koordinasyonu",
    },
    update: {},
  });

  const eventRows = [
    ["event-1", "Staj ve kariyer buluşması", "Kariyer Planlama Merkezi", "Kariyer", "Teknokent · Salon A", "2026-07-14T15:00:00+03:00", 240, "blue"],
    ["event-2", "Açık hava sineması: Interstellar", "Kültür Sanat Topluluğu", "Sosyal", "Doğu Kampüsü Çim Alan", "2026-07-16T20:30:00+03:00", 500, "violet"],
    ["event-3", "Davraz gün doğumu yürüyüşü", "Dağcılık Topluluğu", "Spor", "Kampüs ana kapı buluşma", "2026-07-18T04:45:00+03:00", 60, "coral"],
    ["event-4", "React ile ürün geliştirme atölyesi", "Yazılım Topluluğu", "Teknoloji", "E9 · Lab 2", "2026-07-21T13:00:00+03:00", 80, "mint"],
  ] as const;
  for (const [id, title, organizer, category, location, startsAt, capacity, coverColor] of eventRows) {
    await prisma.event.upsert({
      where: { id },
      create: { id, title, description: `${title} için kampüs etkinliği.`, organizer, category, location, startsAt: new Date(startsAt), capacity, coverColor },
      update: { title, organizer, category, location, startsAt: new Date(startsAt), capacity, coverColor },
    });
  }

  const communityRows = [
    ["community-1", "Yazılım ve İnovasyon", "Açık kaynak, ürün geliştirme ve haftalık kod buluşmaları.", "Teknoloji", "blue", 1248],
    ["community-2", "Girişimcilik Topluluğu", "Fikirden ürüne, ekip bulma ve girişimci buluşmaları.", "Kariyer", "saffron", 836],
    ["community-3", "Dağcılık ve Doğa Sporları", "Isparta rotaları, kamp eğitimleri ve hafta sonu yürüyüşleri.", "Spor", "coral", 692],
    ["community-4", "Fotoğraf Topluluğu", "Kampüs hikâyeleri, fotoğraf yürüyüşleri ve sergiler.", "Sanat", "violet", 514],
    ["community-5", "Sürdürülebilir Kampüs", "Atıksız yaşam, bisiklet ve yeşil kampüs projeleri.", "Sosyal sorumluluk", "mint", 431],
    ["community-6", "Uluslararası Öğrenciler", "Dil değişimi, şehir rehberi ve kültür buluşmaları.", "Kültür", "blue", 903],
  ] as const;
  for (const [id, name, description, category, coverColor, memberCount] of communityRows) {
    await prisma.community.upsert({
      where: { id },
      create: { id, name, description, category, coverColor, memberCount },
      update: { name, description, category, coverColor },
    });
  }

  await prisma.post.upsert({
    where: { id: "post-1" },
    create: {
      id: "post-1",
      authorId: systemUserId,
      type: "ANNOUNCEMENT",
      content: "Yaz dönemi staj programı için şirket–öğrenci buluşmaları yarın Teknokent Salon A’da. CV kontrol masası 14.30’da açılacak.",
      tags: ["staj", "kariyer"],
      likeCount: 86,
      replyCount: 12,
    },
    update: {},
  });

  await prisma.resource.upsert({
    where: { id: "resource-4" },
    create: {
      id: "resource-4",
      ownerId: systemUserId,
      title: "Staj başvurusu CV kontrol listesi",
      description: "Kariyer merkezinin teknik staj başvuruları için önerileri.",
      category: "LINK",
      courseCode: "KARİYER",
      url: "https://www.linkedin.com/jobs/",
      tags: ["staj", "cv"],
      downloadCount: 362,
    },
    update: {},
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
