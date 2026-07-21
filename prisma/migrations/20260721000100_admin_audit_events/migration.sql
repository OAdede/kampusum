CREATE TABLE "admin_audit_events" (
  "id" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "actorId" TEXT,
  "actorLabel" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "detail" TEXT NOT NULL,
  "subjectType" TEXT NOT NULL,
  "subjectId" TEXT,
  "subjectLabel" TEXT NOT NULL,
  "universityId" TEXT,
  "metadata" JSONB,
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_audit_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "admin_audit_events_occurredAt_id_idx" ON "admin_audit_events"("occurredAt", "id");
CREATE INDEX "admin_audit_events_universityId_occurredAt_idx" ON "admin_audit_events"("universityId", "occurredAt");
CREATE INDEX "admin_audit_events_action_occurredAt_idx" ON "admin_audit_events"("action", "occurredAt");
CREATE INDEX "admin_audit_events_actorId_occurredAt_idx" ON "admin_audit_events"("actorId", "occurredAt");

ALTER TABLE "admin_audit_events"
  ADD CONSTRAINT "admin_audit_events_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "admin_audit_events"
  ADD CONSTRAINT "admin_audit_events_universityId_fkey"
  FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Existing production records become the starting point for the append-only log.
INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-user:' || u."id", 'USER_REGISTERED', u."id", COALESCE(u."name", 'İsimsiz kullanıcı'),
  'Kampüsüm''e kayıt oldu', 'Yeni kullanıcı hesabı oluşturuldu.',
  'USER', u."id", COALESCE(u."name", 'İsimsiz kullanıcı'), u."universityId", u."createdAt"
FROM "users" u
WHERE u."id" <> 'system-kampusum-editor'
  AND u."onboardingCompletedAt" IS NOT NULL;

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-post:' || p."id", 'POST_CREATED', p."authorId", COALESCE(u."name", 'İsimsiz kullanıcı'),
  'Yeni paylaşım yaptı', p."type"::TEXT || ' · ' || p."scope"::TEXT,
  'POST', p."id", 'Paylaşım', p."universityId", p."createdAt"
FROM "posts" p
LEFT JOIN "users" u ON u."id" = p."authorId"
WHERE p."authorId" <> 'system-kampusum-editor';

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-resource:' || r."id", 'RESOURCE_CREATED', r."ownerId", COALESCE(u."name", 'İsimsiz kullanıcı'),
  'Yeni kaynak paylaştı', r."category"::TEXT || ' · ' || r."scope"::TEXT,
  'RESOURCE', r."id", LEFT(r."title", 160), r."universityId", r."createdAt"
FROM "resources" r
LEFT JOIN "users" u ON u."id" = r."ownerId"
WHERE r."ownerId" <> 'system-kampusum-editor';

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-event:' || e."id", 'EVENT_CREATED', e."createdById",
  COALESCE(u."name", CASE WHEN e."originType" = 'OFFICIAL_IMPORT' THEN 'Resmî etkinlik kaynağı' ELSE 'Kampüsüm yönetimi' END),
  'Yeni etkinlik yayınladı', LEFT(e."title", 240),
  'EVENT', e."id", LEFT(e."title", 160), e."universityId", e."createdAt"
FROM "events" e
LEFT JOIN "users" u ON u."id" = e."createdById";

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-event-cancelled:' || e."id", 'EVENT_CANCELLED', e."createdById",
  COALESCE(u."name", 'Kampüsüm yönetimi'), 'Etkinliği iptal etti', LEFT(e."title", 240),
  'EVENT', e."id", LEFT(e."title", 160), e."universityId", e."cancelledAt"
FROM "events" e
LEFT JOIN "users" u ON u."id" = e."createdById"
WHERE e."cancelledAt" IS NOT NULL;

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-community:' || c."id", 'COMMUNITY_CREATED', c."createdById", COALESCE(u."name", 'Kampüsüm yönetimi'),
  'Yeni topluluk oluşturdu', LEFT(c."name", 240),
  'COMMUNITY', c."id", LEFT(c."name", 160), c."universityId", c."createdAt"
FROM "communities" c
LEFT JOIN "users" u ON u."id" = c."createdById";

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-deletion-request:' || d."id", 'ACCOUNT_DELETION_REQUESTED', d."userId", COALESCE(u."name", 'Anonimleştirilmiş kullanıcı'),
  'Hesabını silme talebi verdi', 'Hesap güvenli silme sırasına alındı.',
  'USER', d."userId", COALESCE(u."name", 'Anonimleştirilmiş kullanıcı'), COALESCE(u."universityId", univ."id"), d."requestedAt"
FROM "account_deletion_requests" d
JOIN "users" u ON u."id" = d."userId"
LEFT JOIN "universities" univ ON univ."slug" = d."universitySlug";

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-account-deleted:' || d."id", 'ACCOUNT_DELETED', d."userId", 'Anonimleştirilmiş kullanıcı',
  'Kampüsüm''den ayrıldı', 'Hesap silme ve anonimleştirme adımları tamamlandı.',
  'USER', d."userId", 'Anonimleştirilmiş kullanıcı', COALESCE(u."universityId", univ."id"), d."completedAt"
FROM "account_deletion_requests" d
JOIN "users" u ON u."id" = d."userId"
LEFT JOIN "universities" univ ON univ."slug" = d."universitySlug"
WHERE d."state" = 'COMPLETED' AND d."completedAt" IS NOT NULL;

INSERT INTO "admin_audit_events" (
  "id", "action", "actorId", "actorLabel", "title", "detail",
  "subjectType", "subjectId", "subjectLabel", "universityId", "occurredAt"
)
SELECT
  'legacy-moderation:' || m."id", 'MODERATION_ACTION', m."moderatorId", COALESCE(u."name", 'Kampüs moderatörü'),
  'Moderasyon kararı uyguladı', m."subjectType"::TEXT || ' · ' || m."action"::TEXT,
  m."subjectType"::TEXT, m."subjectId", m."subjectType"::TEXT, m."universityId", m."createdAt"
FROM "moderation_actions" m
LEFT JOIN "users" u ON u."id" = m."moderatorId";

-- Vercel Hobby cron jobs run at most once per day; keep source intervals honest.
UPDATE "event_sources" SET "fetchIntervalMinutes" = 1440
WHERE "fetchIntervalMinutes" NOT IN (1440, 10080);
ALTER TABLE "event_sources" DROP CONSTRAINT IF EXISTS "event_sources_fetch_interval_check";
ALTER TABLE "event_sources"
  ADD CONSTRAINT "event_sources_fetch_interval_check"
  CHECK ("fetchIntervalMinutes" IN (1440, 10080));
