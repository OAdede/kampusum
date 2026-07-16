ALTER TYPE "BackgroundJobType" ADD VALUE 'FILE_DELETE';

CREATE TYPE "StoredObjectStatus" AS ENUM ('PENDING', 'ACTIVE', 'REVOKED', 'DELETED');
CREATE TYPE "StoredObjectPurpose" AS ENUM ('POST_IMAGE', 'RESOURCE');

ALTER TABLE "posts" ADD COLUMN "storedObjectId" TEXT;
ALTER TABLE "resources" ADD COLUMN "storedObjectId" TEXT;

CREATE TABLE "stored_objects" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "universityId" TEXT NOT NULL,
  "purpose" "StoredObjectPurpose" NOT NULL,
  "status" "StoredObjectStatus" NOT NULL DEFAULT 'PENDING',
  "fileName" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL,
  "mimeType" TEXT NOT NULL,
  "activatedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "stored_objects_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "stored_objects_key_key" ON "stored_objects"("key");
CREATE INDEX "stored_objects_ownerId_status_idx" ON "stored_objects"("ownerId", "status");
CREATE INDEX "stored_objects_universityId_status_idx" ON "stored_objects"("universityId", "status");
CREATE INDEX "stored_objects_status_revokedAt_idx" ON "stored_objects"("status", "revokedAt");
CREATE UNIQUE INDEX "posts_storedObjectId_key" ON "posts"("storedObjectId");
CREATE UNIQUE INDEX "resources_storedObjectId_key" ON "resources"("storedObjectId");

ALTER TABLE "stored_objects" ADD CONSTRAINT "stored_objects_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stored_objects" ADD CONSTRAINT "stored_objects_universityId_fkey"
  FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_storedObjectId_fkey"
  FOREIGN KEY ("storedObjectId") REFERENCES "stored_objects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "resources" ADD CONSTRAINT "resources_storedObjectId_fkey"
  FOREIGN KEY ("storedObjectId") REFERENCES "stored_objects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "stored_objects" (
  "id", "key", "ownerId", "universityId", "purpose", "status", "fileName", "fileSize", "mimeType"
)
SELECT
  md5(random()::text || clock_timestamp()::text || p."id"),
  substring(p."imageUrl" from 12),
  p."authorId",
  p."universityId",
  'POST_IMAGE'::"StoredObjectPurpose", 'ACTIVE'::"StoredObjectStatus",
  'paylasim-gorseli',
  0,
  'application/octet-stream'
FROM "posts" p
WHERE p."imageUrl" LIKE '/api/files/%' AND p."universityId" IS NOT NULL
ON CONFLICT ("key") DO NOTHING;

UPDATE "posts" p
SET "storedObjectId" = so."id"
FROM "stored_objects" so
WHERE p."imageUrl" LIKE '/api/files/%'
  AND so."key" = substring(p."imageUrl" from 12)
  AND so."purpose" = 'POST_IMAGE';

INSERT INTO "stored_objects" (
  "id", "key", "ownerId", "universityId", "purpose", "status", "fileName", "fileSize", "mimeType"
)
SELECT
  md5(random()::text || clock_timestamp()::text || r."id"),
  substring(r."fileUrl" from 12),
  r."ownerId",
  r."universityId",
  'RESOURCE'::"StoredObjectPurpose", 'ACTIVE'::"StoredObjectStatus",
  COALESCE(r."fileName", 'kampus-kaynagi'),
  COALESCE(r."fileSize", 0),
  COALESCE(r."mimeType", 'application/octet-stream')
FROM "resources" r
WHERE r."fileUrl" LIKE '/api/files/%' AND r."universityId" IS NOT NULL
ON CONFLICT ("key") DO NOTHING;

UPDATE "resources" r
SET "storedObjectId" = so."id"
FROM "stored_objects" so
WHERE r."fileUrl" LIKE '/api/files/%'
  AND so."key" = substring(r."fileUrl" from 12)
  AND so."purpose" = 'RESOURCE';

UPDATE "stored_objects" SET "activatedAt" = "createdAt" WHERE "status" = 'ACTIVE';
