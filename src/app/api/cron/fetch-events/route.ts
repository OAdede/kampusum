import { noStoreJson } from "@/lib/api";
import { runDueBackgroundJobs } from "@/lib/background-jobs";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { enqueueDueEventSourceJobs } from "@/lib/event-ingestion";
import { hasDatabaseConfig } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) return noStoreJson({ error: "Unauthorized" }, { status: 401 });
  if (!hasDatabaseConfig()) return noStoreJson({ error: "Database is not configured." }, { status: 503 });

  try {
    const enqueued = await enqueueDueEventSourceJobs(20);
    const processed = await runDueBackgroundJobs({ types: ["EVENT_SOURCE_FETCH"], limit: 10 });
    return noStoreJson({ success: true, data: { enqueued, ...processed } });
  } catch (error) {
    console.error("Event cron failed", error);
    return noStoreJson({ error: "Event import jobs could not be processed." }, { status: 500 });
  }
}
