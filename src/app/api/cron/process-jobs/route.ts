import { noStoreJson } from "@/lib/api";
import { runDueBackgroundJobs } from "@/lib/background-jobs";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { hasDatabaseConfig } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) return noStoreJson({ error: "Unauthorized" }, { status: 401 });
  if (!hasDatabaseConfig()) return noStoreJson({ error: "Database is not configured." }, { status: 503 });

  try {
    const processed = await runDueBackgroundJobs({ types: ["ACCOUNT_DELETION"], limit: 10 });
    return noStoreJson({ success: true, data: processed });
  } catch (error) {
    console.error("Background job cron failed", error);
    return noStoreJson({ error: "Background jobs could not be processed." }, { status: 500 });
  }
}
