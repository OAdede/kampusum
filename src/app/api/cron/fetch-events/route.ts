import { noStoreJson } from "@/lib/api";
import { runDueBackgroundJobs } from "@/lib/background-jobs";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { enqueueDueEventSourceJobs } from "@/lib/event-ingestion";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { logServerEvent } from "@/lib/observability";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) return noStoreJson({ error: "Unauthorized" }, { status: 401 });
  if (!hasDatabaseConfig()) return noStoreJson({ error: "Database is not configured." }, { status: 503 });

  try {
    const expiredCandidates = await getPrisma().eventCandidate.updateMany({
      where: { status: "PENDING_REVIEW", startsAt: { lt: new Date() } },
      data: { status: "INVALID", rejectionReason: "Etkinlik tarihi onaydan önce geçti." },
    });
    const enqueued = await enqueueDueEventSourceJobs(50);
    const processed = await runDueBackgroundJobs({
      types: ["EVENT_SOURCE_FETCH"],
      limit: 25,
      concurrency: 3,
      timeBudgetMs: 52_000,
    });
    logServerEvent("info", "cron.fetch_events.completed", { expiredCandidates: expiredCandidates.count, enqueued, ...processed });
    return noStoreJson({ success: true, data: { expiredCandidates: expiredCandidates.count, enqueued, ...processed } });
  } catch (error) {
    logServerEvent("error", "cron.fetch_events.failed", {}, error);
    return noStoreJson({ error: "Event import jobs could not be processed." }, { status: 500 });
  }
}
