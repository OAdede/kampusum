import "server-only";

import type { BackgroundJobType, Prisma } from "@/generated/prisma/client";
import { processAccountDeletionJob } from "@/lib/account-deletion";
import { processEventSourceJob } from "@/lib/event-ingestion";
import { getPrisma } from "@/lib/prisma";

async function dispatchJob(type: BackgroundJobType, payload: Prisma.JsonValue) {
  if (type === "ACCOUNT_DELETION") return processAccountDeletionJob(payload);
  if (type === "EVENT_SOURCE_FETCH") return processEventSourceJob(payload);
  throw new Error("Unsupported background job type.");
}

export async function runDueBackgroundJobs(options: { types: BackgroundJobType[]; limit?: number }) {
  const prisma = getPrisma();
  const limit = Math.min(Math.max(options.limit || 10, 1), 25);
  const now = new Date();
  await prisma.backgroundJob.updateMany({
    where: { status: "RUNNING", leaseUntil: { lt: now }, type: { in: options.types } },
    data: { status: "PENDING", lockedAt: null, leaseUntil: null },
  });

  let succeeded = 0;
  let failed = 0;
  for (let index = 0; index < limit; index += 1) {
    const job = await prisma.backgroundJob.findFirst({
      where: { status: "PENDING", runAt: { lte: new Date() }, type: { in: options.types } },
      orderBy: [{ runAt: "asc" }, { createdAt: "asc" }],
    });
    if (!job) break;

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
      failed += 1;
    }
  }

  return { succeeded, failed };
}
