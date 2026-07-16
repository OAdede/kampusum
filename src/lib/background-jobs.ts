import "server-only";

import type { BackgroundJobType, Prisma } from "@/generated/prisma/client";
import { processAccountDeletionJob } from "@/lib/account-deletion";
import { processEventSourceJob } from "@/lib/event-ingestion";
import { getPrisma } from "@/lib/prisma";
import { logServerEvent } from "@/lib/observability";
import { processFileDeleteJob } from "@/lib/stored-objects";

async function dispatchJob(type: BackgroundJobType, payload: Prisma.JsonValue) {
  if (type === "ACCOUNT_DELETION") return processAccountDeletionJob(payload);
  if (type === "EVENT_SOURCE_FETCH") return processEventSourceJob(payload);
  if (type === "FILE_DELETE") return processFileDeleteJob(payload);
  throw new Error("Unsupported background job type.");
}

export async function runDueBackgroundJobs(options: {
  types: BackgroundJobType[];
  limit?: number;
  concurrency?: number;
  timeBudgetMs?: number;
}) {
  const prisma = getPrisma();
  const limit = Math.min(Math.max(options.limit || 10, 1), 25);
  const concurrency = Math.min(Math.max(options.concurrency || 1, 1), 4);
  const deadline = Date.now() + Math.min(Math.max(options.timeBudgetMs || 50_000, 5_000), 55_000);
  const now = new Date();
  await prisma.backgroundJob.updateMany({
    where: { status: "RUNNING", leaseUntil: { lt: now }, type: { in: options.types } },
    data: { status: "PENDING", lockedAt: null, leaseUntil: null },
  });

  let claimedCount = 0;
  let succeeded = 0;
  let failed = 0;

  const worker = async () => {
    while (claimedCount < limit && Date.now() < deadline) {
      const job = await prisma.backgroundJob.findFirst({
        where: { status: "PENDING", runAt: { lte: new Date() }, type: { in: options.types } },
        orderBy: [{ runAt: "asc" }, { createdAt: "asc" }],
      });
      if (!job) return;

      const claimed = await prisma.backgroundJob.updateMany({
        where: { id: job.id, status: "PENDING", runAt: { lte: new Date() } },
        data: {
          status: "RUNNING",
          attempts: { increment: 1 },
          lockedAt: new Date(),
          leaseUntil: new Date(Date.now() + 5 * 60_000),
        },
      });
      if (claimed.count !== 1) continue;
      claimedCount += 1;

      try {
        const result = await dispatchJob(job.type, job.payload);
        await prisma.backgroundJob.update({
          where: { id: job.id },
          data: {
            status: "SUCCEEDED",
            result: JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue,
            completedAt: new Date(),
            lockedAt: null,
            leaseUntil: null,
            lastError: null,
          },
        });
        succeeded += 1;
      } catch (error) {
        const attempts = job.attempts + 1;
        const exhausted = attempts >= job.maxAttempts;
        await prisma.backgroundJob.update({
          where: { id: job.id },
          data: {
            status: exhausted ? "DEAD_LETTER" : "PENDING",
            runAt: exhausted ? job.runAt : new Date(Date.now() + Math.min(2 ** attempts, 60) * 60_000),
            lockedAt: null,
            leaseUntil: null,
            lastError: error instanceof Error ? error.message.slice(0, 2000) : "Unknown background job error",
          },
        });
        if (exhausted) {
          logServerEvent("error", "background_job.dead_letter", {
            jobId: job.id,
            jobType: job.type,
            attempts,
          }, error);
        }
        failed += 1;
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  return { claimed: claimedCount, succeeded, failed };
}
