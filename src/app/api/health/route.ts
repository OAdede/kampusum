import { noStoreJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { logServerEvent } from "@/lib/observability";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!hasDatabaseConfig()) {
    return noStoreJson({ status: "degraded" }, { status: 503 });
  }

  try {
    await getPrisma().$queryRaw`SELECT 1`;
    return noStoreJson({ status: "ok" });
  } catch (error) {
    logServerEvent("error", "health.database_unavailable", {}, error);
    return noStoreJson({ status: "unavailable" }, { status: 503 });
  }
}
