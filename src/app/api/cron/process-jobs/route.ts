import { noStoreJson } from "@/lib/api";
import { runDueBackgroundJobs } from "@/lib/background-jobs";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { hasDatabaseConfig } from "@/lib/prisma";
import { logServerEvent } from "@/lib/observability";
import { cleanupExpiredReportEvidence } from "@/lib/reporting";
import { cleanupOrphanedStoredObjects } from "@/lib/stored-objects";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) return noStoreJson({ error: "Unauthorized" }, { status: 401 });
  if (!hasDatabaseConfig()) return noStoreJson({ error: "Database is not configured." }, { status: 503 });

  try {
    const evidenceDeleted = await cleanupExpiredReportEvidence();
    const orphanedUploads = await cleanupOrphanedStoredObjects();
    const processed = await runDueBackgroundJobs({
      types: ["ACCOUNT_DELETION", "FILE_DELETE"],
      limit: 15,
      concurrency: 2,
      timeBudgetMs: 52_000,
    });
    logServerEvent("info", "cron.process_jobs.completed", { evidenceDeleted, orphanedUploads, ...processed });
    return noStoreJson({ success: true, data: { evidenceDeleted, orphanedUploads, ...processed } });
  } catch (error) {
    logServerEvent("error", "cron.process_jobs.failed", {}, error);
    return noStoreJson({ error: "Background jobs could not be processed." }, { status: 500 });
  }
}
