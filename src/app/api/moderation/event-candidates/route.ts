import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireCampusViewer } from "@/lib/viewer";

export async function GET() {
  const viewer = await requireCampusViewer();
  if (!viewer || viewer.systemRole === "STUDENT") return noStoreJson({ error: "Moderatör yetkisi gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:event-candidates:list`, 120, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const candidates = await getPrisma().eventCandidate.findMany({
    where: { universityId: viewer.university.id, status: "PENDING_REVIEW", startsAt: { gte: new Date(Date.now() - 24 * 60 * 60_000) } },
    orderBy: [{ startsAt: "asc" }, { detectedAt: "asc" }],
    take: 100,
    select: {
      id: true,
      title: true,
      description: true,
      organizer: true,
      location: true,
      startsAt: true,
      endsAt: true,
      canonicalUrl: true,
      detectedAt: true,
      source: { select: { id: true, name: true, feedUrl: true, kind: true } },
    },
  });
  return noStoreJson({ success: true, data: candidates });
}
