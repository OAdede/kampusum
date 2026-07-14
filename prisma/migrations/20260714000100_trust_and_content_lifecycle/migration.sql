CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "ContentStatus" AS ENUM ('ACTIVE', 'HIDDEN', 'REMOVED');
CREATE TYPE "NotificationType" AS ENUM ('POST_LIKE', 'POST_REPLY', 'EVENT_UPDATED', 'EVENT_CANCELLED', 'MODERATION', 'SYSTEM');
CREATE TYPE "ModerationActionType" AS ENUM ('REPORT_REVIEWED', 'REPORT_DISMISSED', 'CONTENT_HIDDEN', 'CONTENT_REMOVED', 'CONTENT_RESTORED', 'USER_SUSPENDED', 'USER_RESTORED');

ALTER TYPE "ReportSubjectType" ADD VALUE 'REPLY';
ALTER TYPE "ReportSubjectType" ADD VALUE 'USER';

ALTER TABLE "users"
  ADD COLUMN "accountStatus" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "suspendedAt" TIMESTAMP(3),
  ADD COLUMN "suspensionReason" TEXT,
  ADD COLUMN "termsVersion" TEXT,
  ADD COLUMN "privacyVersion" TEXT;

ALTER TABLE "posts" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "post_replies" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "resources" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "events"
  ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "cancelledAt" TIMESTAMP(3);
ALTER TABLE "communities" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "content_reports"
  ADD COLUMN "resolution" TEXT,
  ADD COLUMN "resolvedAt" TIMESTAMP(3);

CREATE TABLE "notifications" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "actorId" TEXT,
  "universityId" TEXT,
  "type" "NotificationType" NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "href" TEXT,
  "dedupeKey" TEXT,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_blocks" (
  "blockerId" TEXT NOT NULL,
  "blockedId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_blocks_pkey" PRIMARY KEY ("blockerId", "blockedId"),
  CONSTRAINT "user_blocks_not_self" CHECK ("blockerId" <> "blockedId")
);

CREATE TABLE "moderation_actions" (
  "id" TEXT NOT NULL,
  "moderatorId" TEXT NOT NULL,
  "universityId" TEXT NOT NULL,
  "reportId" TEXT,
  "subjectType" "ReportSubjectType" NOT NULL,
  "subjectId" TEXT NOT NULL,
  "action" "ModerationActionType" NOT NULL,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "notifications_dedupeKey_key" ON "notifications"("dedupeKey");
CREATE INDEX "notifications_userId_readAt_createdAt_idx" ON "notifications"("userId", "readAt", "createdAt");
CREATE INDEX "notifications_universityId_createdAt_idx" ON "notifications"("universityId", "createdAt");
CREATE INDEX "user_blocks_blockedId_idx" ON "user_blocks"("blockedId");
CREATE INDEX "moderation_actions_universityId_createdAt_idx" ON "moderation_actions"("universityId", "createdAt");
CREATE INDEX "moderation_actions_reportId_idx" ON "moderation_actions"("reportId");
CREATE INDEX "moderation_actions_subjectType_subjectId_idx" ON "moderation_actions"("subjectType", "subjectId");

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_moderatorId_fkey" FOREIGN KEY ("moderatorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "content_reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;
