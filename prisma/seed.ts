import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { universityCatalog } from "../src/data/universities";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePostgresConnectionString } from "../src/lib/database-url";
import { universityDetails } from "../src/lib/universities";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to seed the database.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: normalizePostgresConnectionString(connectionString),
  }),
});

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
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
