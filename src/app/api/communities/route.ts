import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { getCommunitiesPageData } from "@/lib/campus-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { communityInputSchema, entityIdSchema } from "@/lib/validators";
import { requireCampusExperienceViewer, requireCampusViewer } from "@/lib/viewer";

export async function GET(request: Request) {
  const viewer = await requireCampusExperienceViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const rateLimit = await checkRateLimit(`${viewer.id}:communities:read`, 120, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const cursorValue = new URL(request.url).searchParams.get("cursor");
  const cursor = cursorValue ? entityIdSchema.safeParse(cursorValue) : null;
  if (cursor && !cursor.success) return noStoreJson({ error: "Topluluk imleci geçersiz." }, { status: 400 });
  try {
    return noStoreJson({ success: true, data: await getCommunitiesPageData({ cursor: cursor?.data, limit: 24 }) });
  } catch (error) {
    console.error("Community pagination failed", error);
    return noStoreJson({ error: "Toplulukların devamı yüklenemedi." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Topluluk oluşturmak için canlı veritabanı gerekli." }, { status: 503 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:communities:create`, 3, 24 * 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, communityInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    const community = await getPrisma().$transaction(async (tx) => {
      const created = await tx.community.create({
        data: {
          universityId: viewer.university.id,
          createdById: viewer.id,
          name: parsed.data.name,
          description: parsed.data.description,
          category: parsed.data.category,
          coverColor: parsed.data.coverColor,
          memberCount: 1,
          members: { create: { userId: viewer.id, role: "LEAD" } },
        },
        select: { id: true, name: true, category: true, createdAt: true },
      });
      await recordAdminAuditEvent(tx, {
        action: "COMMUNITY_CREATED",
        actorId: viewer.id,
        actorLabel: viewer.name,
        title: "Yeni topluluk oluşturdu",
        detail: `${created.category} · ${created.name}`,
        subjectType: "COMMUNITY",
        subjectId: created.id,
        subjectLabel: created.name,
        universityId: viewer.university.id,
        occurredAt: created.createdAt,
      });
      return created;
    });
    return noStoreJson({ success: true, data: community }, { status: 201 });
  } catch (error) {
    const isDuplicate = isUniqueConstraintError(error);
    if (isDuplicate) {
      return noStoreJson({ error: "Bu kampüste aynı adlı bir topluluk zaten var." }, { status: 409 });
    }
    console.error("Community creation failed", error);
    return noStoreJson({ error: "Topluluk oluşturulamadı. Yeniden dene." }, { status: 500 });
  }
}
