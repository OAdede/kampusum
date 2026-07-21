import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { requireCampusAdminViewer } from "@/lib/access-control";
import { assertSafeEventSourceUrl } from "@/lib/event-ingestion-core";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, eventSourceInputSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const viewer = await requireCampusAdminViewer();
  if (!viewer) return noStoreJson({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  const requestedUniversityId = new URL(request.url).searchParams.get("universite");
  const universityId = requestedUniversityId
    ? entityIdSchema.safeParse(requestedUniversityId)
    : null;
  if (universityId && !universityId.success) {
    return noStoreJson({ error: "Geçersiz üniversite kimliği." }, { status: 400 });
  }
  const sources = await getPrisma().eventSource.findMany({
    where: universityId?.data ? { universityId: universityId.data } : {},
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      universityId: true,
      university: { select: { name: true } },
      name: true,
      feedUrl: true,
      kind: true,
      status: true,
      nextFetchAt: true,
      lastSuccessAt: true,
      fetchIntervalMinutes: true,
      consecutiveFailures: true,
      lastError: true,
    },
  });
  return noStoreJson({
    success: true,
    data: sources.map(({ university, ...source }) => ({
      ...source,
      universityName: university.name,
    })),
  });
}

export async function POST(request: Request) {
  const viewer = await requireCampusAdminViewer();
  if (!viewer) return noStoreJson({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:event-sources:create`, 20, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, eventSourceInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    const prisma = getPrisma();
    const university = await prisma.university.findFirst({
      where: { id: parsed.data.universityId, isActive: true },
      select: { id: true, name: true },
    });
    if (!university) {
      return noStoreJson({ error: "Etkinlik kaynağı için aktif bir üniversite seçin." }, { status: 404 });
    }
    const url = assertSafeEventSourceUrl(parsed.data.feedUrl).toString();
    const source = await prisma.eventSource.upsert({
      where: { universityId_feedUrl: { universityId: university.id, feedUrl: url } },
      create: { universityId: university.id, name: parsed.data.name, feedUrl: url, kind: parsed.data.kind, fetchIntervalMinutes: parsed.data.fetchIntervalMinutes },
      update: { name: parsed.data.name, kind: parsed.data.kind, fetchIntervalMinutes: parsed.data.fetchIntervalMinutes, status: "ACTIVE", nextFetchAt: new Date(), consecutiveFailures: 0, lastError: null },
      select: { id: true, universityId: true, name: true, feedUrl: true, kind: true, status: true, fetchIntervalMinutes: true },
    });
    return noStoreJson({
      success: true,
      data: { ...source, universityName: university.name },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Event source")) return noStoreJson({ error: error.message }, { status: 400 });
    console.error("Event source create failed", error);
    return noStoreJson({ error: "Etkinlik kaynağı kaydedilemedi." }, { status: 500 });
  }
}
