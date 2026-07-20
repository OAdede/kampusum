import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { requireCampusModeratorViewer } from "@/lib/access-control";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const viewer = await requireCampusModeratorViewer();
  if (!viewer) return noStoreJson({ error: "Moderatör yetkisi gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:event-candidates:list`, 120, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const requestedUniversityId = new URL(request.url).searchParams.get("universite");
  const parsedUniversityId = requestedUniversityId
    ? entityIdSchema.safeParse(requestedUniversityId)
    : null;
  if (parsedUniversityId && !parsedUniversityId.success) {
    return noStoreJson({ error: "Geçersiz üniversite kimliği." }, { status: 400 });
  }
  const universityId = viewer.systemRole === "ADMIN"
    ? parsedUniversityId?.data ?? null
    : viewer.university.id;

  const candidates = await getPrisma().eventCandidate.findMany({
    where: {
      ...(universityId ? { universityId } : {}),
      status: "PENDING_REVIEW",
      startsAt: { gte: new Date(Date.now() - 24 * 60 * 60_000) },
    },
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
      universityId: true,
      university: { select: { name: true } },
      source: { select: { id: true, name: true, feedUrl: true, kind: true } },
    },
  });
  return noStoreJson({
    success: true,
    data: candidates.map(({ university, ...candidate }) => ({
      ...candidate,
      universityName: university.name,
    })),
  });
}
