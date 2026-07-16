import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { normalizePostgresConnectionString, postgresSchemaFromConnectionString } from "@/lib/database-url";

const globalForPrisma = globalThis as unknown as {
  campusPrisma?: PrismaClient;
};

export function hasDatabaseConfig(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPrisma(): PrismaClient {
  if (globalForPrisma.campusPrisma) {
    return globalForPrisma.campusPrisma;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const adapter = new PrismaPg(
    { connectionString: normalizePostgresConnectionString(connectionString) },
    { schema: postgresSchemaFromConnectionString(connectionString) },
  );
  const client = new PrismaClient({ adapter });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.campusPrisma = client;
  }

  return client;
}
