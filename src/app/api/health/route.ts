import { noStoreJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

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
    console.error("Health check failed", error);
    return noStoreJson({ status: "unavailable" }, { status: 503 });
  }
}
