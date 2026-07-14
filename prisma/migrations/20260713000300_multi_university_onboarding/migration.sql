-- Add explicit campus tenancy and onboarding state.
CREATE TYPE "CampusRole" AS ENUM ('STUDENT', 'GRADUATE', 'STAFF');
CREATE TYPE "CampusMembershipStatus" AS ENUM ('SELF_DECLARED', 'ACADEMIC_EMAIL_VERIFIED', 'INSTITUTION_VERIFIED');
CREATE TYPE "ReportSubjectType" AS ENUM ('POST', 'RESOURCE', 'EVENT', 'COMMUNITY');
CREATE TYPE "ReportReason" AS ENUM ('SPAM', 'HARASSMENT', 'PRIVACY', 'COPYRIGHT', 'MISLEADING', 'OTHER');
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED');

CREATE TABLE "universities" (
    "id" TEXT NOT NULL,
    "externalId" INTEGER,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "location" TEXT,
    "source" TEXT NOT NULL DEFAULT 'YÖK Atlas',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "universities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "content_reports" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "universityId" TEXT NOT NULL,
    "subjectType" "ReportSubjectType" NOT NULL,
    "subjectId" TEXT NOT NULL,
    "reason" "ReportReason" NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "content_reports_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "users"
    ADD COLUMN "campusRole" "CampusRole" NOT NULL DEFAULT 'STUDENT',
    ADD COLUMN "campusMembershipStatus" "CampusMembershipStatus" NOT NULL DEFAULT 'SELF_DECLARED',
    ADD COLUMN "universityId" TEXT,
    ADD COLUMN "onboardingCompletedAt" TIMESTAMP(3),
    ADD COLUMN "termsAcceptedAt" TIMESTAMP(3),
    ADD COLUMN "privacyAcceptedAt" TIMESTAMP(3);

ALTER TABLE "posts" ADD COLUMN "universityId" TEXT;
ALTER TABLE "resources" ADD COLUMN "universityId" TEXT, ADD COLUMN "rightsConfirmedAt" TIMESTAMP(3);
ALTER TABLE "events" ADD COLUMN "universityId" TEXT, ADD COLUMN "createdById" TEXT;
ALTER TABLE "communities" ADD COLUMN "universityId" TEXT, ADD COLUMN "createdById" TEXT;

DROP INDEX "users_studentNo_key";
DROP INDEX "communities_name_key";

CREATE UNIQUE INDEX "universities_externalId_key" ON "universities"("externalId");
CREATE UNIQUE INDEX "universities_name_key" ON "universities"("name");
CREATE UNIQUE INDEX "universities_slug_key" ON "universities"("slug");
CREATE INDEX "universities_name_idx" ON "universities"("name");
CREATE UNIQUE INDEX "users_universityId_studentNo_key" ON "users"("universityId", "studentNo");
CREATE INDEX "users_universityId_idx" ON "users"("universityId");
CREATE INDEX "posts_universityId_createdAt_idx" ON "posts"("universityId", "createdAt");
CREATE INDEX "resources_universityId_createdAt_idx" ON "resources"("universityId", "createdAt");
CREATE INDEX "events_universityId_startsAt_idx" ON "events"("universityId", "startsAt");
CREATE INDEX "events_createdById_idx" ON "events"("createdById");
CREATE UNIQUE INDEX "communities_universityId_name_key" ON "communities"("universityId", "name");
CREATE INDEX "communities_universityId_memberCount_idx" ON "communities"("universityId", "memberCount");
CREATE INDEX "communities_createdById_idx" ON "communities"("createdById");
CREATE UNIQUE INDEX "content_reports_reporterId_subjectType_subjectId_key" ON "content_reports"("reporterId", "subjectType", "subjectId");
CREATE INDEX "content_reports_universityId_status_createdAt_idx" ON "content_reports"("universityId", "status", "createdAt");
CREATE INDEX "content_reports_subjectType_subjectId_idx" ON "content_reports"("subjectType", "subjectId");

ALTER TABLE "users" ADD CONSTRAINT "users_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resources" ADD CONSTRAINT "resources_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "communities" ADD CONSTRAINT "communities_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "communities" ADD CONSTRAINT "communities_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The previous seed was presentation-only. Remove only its stable IDs; real user content is kept
-- and will be assigned to the user's selected campus during onboarding.
DELETE FROM "events" WHERE "id" IN ('event-1', 'event-2', 'event-3', 'event-4');
DELETE FROM "communities" WHERE "id" IN ('community-1', 'community-2', 'community-3', 'community-4', 'community-5', 'community-6');
DELETE FROM "posts" WHERE "id" = 'post-1';
DELETE FROM "resources" WHERE "id" = 'resource-4';
DELETE FROM "users" WHERE "id" = 'kampusum-system';
