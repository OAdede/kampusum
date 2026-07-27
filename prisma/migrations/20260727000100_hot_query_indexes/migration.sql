-- Covering indexes for the campus reads that run on every page load.
-- Every content list filters on `status` (and scope/university) before ordering
-- by `createdAt`, but no existing composite index contained `status`, so those
-- queries fell back to the university/scope index plus a heap filter and sort.

-- CreateIndex
CREATE INDEX "posts_universityId_status_createdAt_idx" ON "posts"("universityId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "posts_scope_status_createdAt_idx" ON "posts"("scope", "status", "createdAt");

-- CreateIndex
CREATE INDEX "resources_universityId_status_createdAt_idx" ON "resources"("universityId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "resources_scope_status_createdAt_idx" ON "resources"("scope", "status", "createdAt");

-- Campus directory and moderation reads filter on accountStatus and then sort.
-- CreateIndex
CREATE INDEX "users_universityId_accountStatus_name_idx" ON "users"("universityId", "accountStatus", "name");

-- CreateIndex
CREATE INDEX "users_universityId_accountStatus_suspendedAt_idx" ON "users"("universityId", "accountStatus", "suspendedAt");

-- Join tables were reachable only through their composite primary key, whose
-- leading column is `userId`. Attendee/member counts and the resource cascade
-- delete all look these up by the second column instead.
-- CreateIndex
CREATE INDEX "event_rsvps_eventId_idx" ON "event_rsvps"("eventId");

-- CreateIndex
CREATE INDEX "community_members_communityId_idx" ON "community_members"("communityId");

-- CreateIndex
CREATE INDEX "bookmarks_resourceId_idx" ON "bookmarks"("resourceId");

-- Orphaned-upload sweeper filters PENDING objects older than a cutoff.
-- CreateIndex
CREATE INDEX "stored_objects_status_createdAt_idx" ON "stored_objects"("status", "createdAt");
