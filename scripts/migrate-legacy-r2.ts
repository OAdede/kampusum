import "dotenv/config";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePostgresConnectionString, postgresSchemaFromConnectionString } from "../src/lib/database-url";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  const bucket = process.env.R2_BUCKET_NAME;
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!connectionString || !bucket || !accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Legacy R2 migration configuration is incomplete.");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg(
      { connectionString: normalizePostgresConnectionString(connectionString) },
      { schema: postgresSchemaFromConnectionString(connectionString) },
    ),
  });
  const r2 = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  try {
    const legacyResources = await prisma.resource.findMany({
      where: { fileUrl: { contains: "r2.dev" } },
      select: {
        id: true,
        ownerId: true,
        fileUrl: true,
        university: { select: { slug: true } },
      },
    });

    let migrated = 0;
    for (const resource of legacyResources) {
      if (!resource.fileUrl || !resource.university) {
        throw new Error("A legacy resource is missing its campus assignment.");
      }

      const oldKey = decodeURIComponent(new URL(resource.fileUrl).pathname.replace(/^\/+/, ""));
      const fileName = oldKey.split("/").filter(Boolean).pop();
      if (!fileName) throw new Error("A legacy resource has an invalid object key.");

      const newKey = `${resource.university.slug}/${resource.ownerId}/${fileName}`;
      const source = await r2.send(new GetObjectCommand({ Bucket: bucket, Key: oldKey }));
      if (!source.Body) throw new Error("A legacy object could not be read.");

      const bytes = await source.Body.transformToByteArray();
      await r2.send(new PutObjectCommand({
        Bucket: bucket,
        Key: newKey,
        Body: bytes,
        ContentLength: bytes.byteLength,
        ContentType: source.ContentType,
        ContentDisposition: source.ContentDisposition,
        CacheControl: "private, no-store",
        Metadata: source.Metadata,
      }));
      await r2.send(new HeadObjectCommand({ Bucket: bucket, Key: newKey }));

      const protectedPath = `/api/files/${newKey
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`;
      await prisma.resource.update({
        where: { id: resource.id },
        data: { fileUrl: protectedPath },
      });

      if (oldKey !== newKey) {
        await r2.send(new DeleteObjectCommand({ Bucket: bucket, Key: oldKey }));
      }
      migrated += 1;
    }

    console.log(JSON.stringify({ migrated }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Legacy R2 migration failed.");
  process.exitCode = 1;
});
