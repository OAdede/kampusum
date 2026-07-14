ALTER TYPE "AccountStatus" ADD VALUE 'DELETION_PENDING';
ALTER TYPE "AccountStatus" ADD VALUE 'DELETED';

CREATE TYPE "ContentScope" AS ENUM ('LOCAL', 'GLOBAL');
CREATE TYPE "VerificationType" AS ENUM ('LINKEDIN_ACCOUNT', 'SELF_DECLARED_UNIVERSITY', 'ACADEMIC_EMAIL', 'COMMUNITY_MANAGER', 'OFFICIAL_ORGANIZER', 'CAMPUS_AMBASSADOR');
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REVOKED', 'EXPIRED');
CREATE TYPE "UniversityLinkType" AS ENUM ('CATALOG', 'WEBSITE', 'STUDENT_AFFAIRS', 'ACADEMIC_CALENDAR', 'LIBRARY', 'EVENTS', 'MAP', 'OTHER');
CREATE TYPE "UniversityBootstrapStatus" AS ENUM ('PENDING', 'READY', 'FAILED');
CREATE TYPE "EventOriginType" AS ENUM ('USER', 'COMMUNITY', 'ADMIN', 'OFFICIAL_IMPORT');
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED', 'ARCHIVED');
CREATE TYPE "EventSourceKind" AS ENUM ('RSS', 'ICS');
CREATE TYPE "EventSourceStatus" AS ENUM ('ACTIVE', 'PAUSED', 'DISABLED');
CREATE TYPE "EventCandidateStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'DUPLICATE', 'INVALID');
CREATE TYPE "AccountDeletionState" AS ENUM ('DELETION_PENDING', 'PROCESSING', 'FAILED_RETRYABLE', 'COMPLETED', 'CANCELLED');
CREATE TYPE "AccountDeletionStep" AS ENUM ('CONTENT_CLEANUP', 'FILE_CLEANUP', 'MESSAGE_ANONYMIZATION', 'FINALIZE');
CREATE TYPE "BackgroundJobType" AS ENUM ('ACCOUNT_DELETION', 'EVENT_SOURCE_FETCH');
CREATE TYPE "BackgroundJobStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'DEAD_LETTER');

ALTER TABLE "users" ADD COLUMN "deletedAt" TIMESTAMP(3);

ALTER TABLE "universities"
  ADD COLUMN "bootstrapStatus" "UniversityBootstrapStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "bootstrapVersion" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "bootstrappedAt" TIMESTAMP(3);

ALTER TABLE "posts"
  ADD COLUMN "scope" "ContentScope" NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN "sourceKey" TEXT,
  ADD COLUMN "sourceName" TEXT,
  ADD COLUMN "sourceUrl" TEXT,
  ADD CONSTRAINT "posts_global_scope_check" CHECK ("scope" <> 'GLOBAL' OR "universityId" IS NULL);

ALTER TABLE "resources"
  ADD COLUMN "scope" "ContentScope" NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN "sourceKey" TEXT,
  ADD COLUMN "sourceName" TEXT,
  ADD CONSTRAINT "resources_global_scope_check" CHECK ("scope" <> 'GLOBAL' OR "universityId" IS NULL);

ALTER TABLE "events"
  ADD COLUMN "scope" "ContentScope" NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN "originType" "EventOriginType" NOT NULL DEFAULT 'USER',
  ADD COLUMN "publicationStatus" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
  ADD COLUMN "sourceId" TEXT,
  ADD COLUMN "sourceCandidateId" TEXT,
  ADD COLUMN "canonicalUrl" TEXT,
  ADD COLUMN "fingerprint" TEXT,
  ADD COLUMN "sourcePublishedAt" TIMESTAMP(3),
  ADD COLUMN "lastSyncedAt" TIMESTAMP(3),
  ADD CONSTRAINT "events_global_scope_check" CHECK ("scope" <> 'GLOBAL' OR "universityId" IS NULL);

ALTER TABLE "content_reports" DROP CONSTRAINT "content_reports_reporterId_fkey";
ALTER TABLE "content_reports" ALTER COLUMN "reporterId" DROP NOT NULL;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports"
  ADD COLUMN "postId" TEXT,
  ADD COLUMN "replyId" TEXT,
  ADD COLUMN "resourceId" TEXT,
  ADD COLUMN "eventId" TEXT,
  ADD COLUMN "communityId" TEXT,
  ADD COLUMN "messageId" TEXT,
  ADD COLUMN "reportedUserId" TEXT;

ALTER TABLE "direct_messages" DROP CONSTRAINT "direct_messages_senderId_fkey";
ALTER TABLE "direct_messages" ALTER COLUMN "senderId" DROP NOT NULL;
ALTER TABLE "direct_messages" ADD CONSTRAINT "direct_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "user_verifications" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "VerificationType" NOT NULL,
  "status" "VerificationStatus" NOT NULL DEFAULT 'VERIFIED',
  "issuer" TEXT NOT NULL DEFAULT 'KAMPUSUM',
  "metadata" JSONB,
  "verifiedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_verifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "university_links" (
  "id" TEXT NOT NULL,
  "universityId" TEXT NOT NULL,
  "type" "UniversityLinkType" NOT NULL,
  "title" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "sourceName" TEXT NOT NULL,
  "sourceVerifiedAt" TIMESTAMP(3),
  "lastCheckedAt" TIMESTAMP(3),
  "disabledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "university_links_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "event_sources" (
  "id" TEXT NOT NULL,
  "universityId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "feedUrl" TEXT NOT NULL,
  "kind" "EventSourceKind" NOT NULL,
  "status" "EventSourceStatus" NOT NULL DEFAULT 'ACTIVE',
  "fetchIntervalMinutes" INTEGER NOT NULL DEFAULT 1440,
  "nextFetchAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastFetchedAt" TIMESTAMP(3),
  "lastSuccessAt" TIMESTAMP(3),
  "etag" TEXT,
  "lastModified" TEXT,
  "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "event_sources_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_sources_fetch_interval_check" CHECK ("fetchIntervalMinutes" >= 60)
);

CREATE TABLE "event_import_runs" (
  "id" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "fetchedCount" INTEGER NOT NULL DEFAULT 0,
  "createdCount" INTEGER NOT NULL DEFAULT 0,
  "updatedCount" INTEGER NOT NULL DEFAULT 0,
  "duplicateCount" INTEGER NOT NULL DEFAULT 0,
  "invalidCount" INTEGER NOT NULL DEFAULT 0,
  "errorSummary" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "event_import_runs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "event_candidates" (
  "id" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "universityId" TEXT NOT NULL,
  "fingerprint" TEXT NOT NULL,
  "externalId" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "organizer" TEXT NOT NULL,
  "location" TEXT NOT NULL,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3),
  "canonicalUrl" TEXT,
  "rawPayload" JSONB NOT NULL,
  "status" "EventCandidateStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "reviewedById" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "rejectionReason" TEXT,
  "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "event_candidates_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "report_evidence" (
  "id" TEXT NOT NULL,
  "reportId" TEXT NOT NULL,
  "subjectType" "ReportSubjectType" NOT NULL,
  "subjectId" TEXT NOT NULL,
  "authorId" TEXT,
  "postId" TEXT,
  "replyId" TEXT,
  "resourceId" TEXT,
  "eventId" TEXT,
  "communityId" TEXT,
  "messageId" TEXT,
  "reportedUserId" TEXT,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "snapshot" JSONB NOT NULL,
  "context" JSONB NOT NULL,
  "contentHash" TEXT NOT NULL,
  "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "retentionUntil" TIMESTAMP(3),
  CONSTRAINT "report_evidence_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "account_deletion_requests" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "state" "AccountDeletionState" NOT NULL DEFAULT 'DELETION_PENDING',
  "currentStep" "AccountDeletionStep" NOT NULL DEFAULT 'CONTENT_CLEANUP',
  "universitySlug" TEXT,
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "account_deletion_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "background_jobs" (
  "id" TEXT NOT NULL,
  "type" "BackgroundJobType" NOT NULL,
  "status" "BackgroundJobStatus" NOT NULL DEFAULT 'PENDING',
  "idempotencyKey" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "result" JSONB,
  "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  "lockedAt" TIMESTAMP(3),
  "leaseUntil" TIMESTAMP(3),
  "lastError" TEXT,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "background_jobs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "posts_sourceKey_key" ON "posts"("sourceKey");
CREATE INDEX "posts_scope_createdAt_idx" ON "posts"("scope", "createdAt");
CREATE UNIQUE INDEX "resources_sourceKey_key" ON "resources"("sourceKey");
CREATE INDEX "resources_scope_createdAt_idx" ON "resources"("scope", "createdAt");
CREATE UNIQUE INDEX "events_sourceCandidateId_key" ON "events"("sourceCandidateId");
CREATE UNIQUE INDEX "events_fingerprint_key" ON "events"("fingerprint");
CREATE INDEX "events_scope_publicationStatus_startsAt_idx" ON "events"("scope", "publicationStatus", "startsAt");
CREATE INDEX "events_sourceId_startsAt_idx" ON "events"("sourceId", "startsAt");
CREATE UNIQUE INDEX "user_verifications_userId_type_issuer_key" ON "user_verifications"("userId", "type", "issuer");
CREATE INDEX "user_verifications_userId_status_idx" ON "user_verifications"("userId", "status");
CREATE UNIQUE INDEX "university_links_universityId_type_url_key" ON "university_links"("universityId", "type", "url");
CREATE INDEX "university_links_universityId_disabledAt_idx" ON "university_links"("universityId", "disabledAt");
CREATE UNIQUE INDEX "event_sources_universityId_feedUrl_key" ON "event_sources"("universityId", "feedUrl");
CREATE INDEX "event_sources_status_nextFetchAt_idx" ON "event_sources"("status", "nextFetchAt");
CREATE INDEX "event_import_runs_sourceId_startedAt_idx" ON "event_import_runs"("sourceId", "startedAt");
CREATE UNIQUE INDEX "event_candidates_universityId_fingerprint_key" ON "event_candidates"("universityId", "fingerprint");
CREATE INDEX "event_candidates_universityId_status_startsAt_idx" ON "event_candidates"("universityId", "status", "startsAt");
CREATE UNIQUE INDEX "report_evidence_reportId_key" ON "report_evidence"("reportId");
CREATE INDEX "report_evidence_subjectType_subjectId_idx" ON "report_evidence"("subjectType", "subjectId");
CREATE INDEX "report_evidence_retentionUntil_idx" ON "report_evidence"("retentionUntil");
CREATE INDEX "content_reports_postId_idx" ON "content_reports"("postId");
CREATE INDEX "content_reports_replyId_idx" ON "content_reports"("replyId");
CREATE INDEX "content_reports_resourceId_idx" ON "content_reports"("resourceId");
CREATE INDEX "content_reports_eventId_idx" ON "content_reports"("eventId");
CREATE INDEX "content_reports_communityId_idx" ON "content_reports"("communityId");
CREATE INDEX "content_reports_messageId_idx" ON "content_reports"("messageId");
CREATE INDEX "content_reports_reportedUserId_idx" ON "content_reports"("reportedUserId");
CREATE INDEX "report_evidence_authorId_idx" ON "report_evidence"("authorId");
CREATE INDEX "report_evidence_postId_idx" ON "report_evidence"("postId");
CREATE INDEX "report_evidence_replyId_idx" ON "report_evidence"("replyId");
CREATE INDEX "report_evidence_resourceId_idx" ON "report_evidence"("resourceId");
CREATE INDEX "report_evidence_eventId_idx" ON "report_evidence"("eventId");
CREATE INDEX "report_evidence_communityId_idx" ON "report_evidence"("communityId");
CREATE INDEX "report_evidence_messageId_idx" ON "report_evidence"("messageId");
CREATE INDEX "report_evidence_reportedUserId_idx" ON "report_evidence"("reportedUserId");
CREATE UNIQUE INDEX "account_deletion_requests_userId_key" ON "account_deletion_requests"("userId");
CREATE INDEX "account_deletion_requests_state_updatedAt_idx" ON "account_deletion_requests"("state", "updatedAt");
CREATE UNIQUE INDEX "background_jobs_idempotencyKey_key" ON "background_jobs"("idempotencyKey");
CREATE INDEX "background_jobs_status_runAt_idx" ON "background_jobs"("status", "runAt");
CREATE INDEX "background_jobs_type_status_runAt_idx" ON "background_jobs"("type", "status", "runAt");

ALTER TABLE "events" ADD CONSTRAINT "events_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "event_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_sourceCandidateId_fkey" FOREIGN KEY ("sourceCandidateId") REFERENCES "event_candidates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "user_verifications" ADD CONSTRAINT "user_verifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "university_links" ADD CONSTRAINT "university_links_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_sources" ADD CONSTRAINT "event_sources_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_import_runs" ADD CONSTRAINT "event_import_runs_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "event_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_candidates" ADD CONSTRAINT "event_candidates_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "event_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_candidates" ADD CONSTRAINT "event_candidates_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_replyId_fkey" FOREIGN KEY ("replyId") REFERENCES "post_replies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "resources"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "direct_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_reportedUserId_fkey" FOREIGN KEY ("reportedUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "content_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_replyId_fkey" FOREIGN KEY ("replyId") REFERENCES "post_replies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "resources"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "direct_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_reportedUserId_fkey" FOREIGN KEY ("reportedUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "account_deletion_requests" ADD CONSTRAINT "account_deletion_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
