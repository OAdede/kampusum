import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { assertSafeEventSourceUrl } from "@/lib/event-ingestion-core";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { eventSourceInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function GET() {
  const viewer = await requireCampusViewer();
  if (!viewer || viewer.systemRole !== "ADMIN") return noStoreJson({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  const sources = await getPrisma().eventSource.findMany({
    where: { universityId: viewer.university.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, feedUrl: true, kind: true, status: true, nextFetchAt: true, lastSuccessAt: true, consecutiveFailures: true, lastError: true },
  });
  return noStoreJson({ success: true, data: sources });
}

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer || viewer.systemRole !== "ADMIN") return noStoreJson({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:event-sources:create`, 20, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, eventSourceInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    const url = assertSafeEventSourceUrl(parsed.data.feedUrl).toString();
    const source = await getPrisma().eventSource.upsert({
      where: { universityId_feedUrl: { universityId: viewer.university.id, feedUrl: url } },
      create: { universityId: viewer.university.id, name: parsed.data.name, feedUrl: url, kind: parsed.data.kind, fetchIntervalMinutes: parsed.data.fetchIntervalMinutes },
      update: { name: parsed.data.name, kind: parsed.data.kind, fetchIntervalMinutes: parsed.data.fetchIntervalMinutes, status: "ACTIVE", nextFetchAt: new Date(), consecutiveFailures: 0, lastError: null },
      select: { id: true, name: true, feedUrl: true, kind: true, status: true },
    });
    return noStoreJson({ success: true, data: source }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Event source")) return noStoreJson({ error: error.message }, { status: 400 });
    console.error("Event source create failed", error);
    return noStoreJson({ error: "Etkinlik kaynağı kaydedilemedi." }, { status: 500 });
  }
}
