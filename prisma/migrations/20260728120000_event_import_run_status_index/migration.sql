CREATE INDEX "event_import_runs_status_startedAt_idx"
ON "event_import_runs"("status", "startedAt");
