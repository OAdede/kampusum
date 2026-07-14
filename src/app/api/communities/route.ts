import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { communityInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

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
    const community = await getPrisma().community.create({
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
      select: { id: true, name: true },
    });
    return noStoreJson({ success: true, data: community }, { status: 201 });
  } catch (error) {
    const isDuplicate = error instanceof Error && error.message.includes("Unique constraint");
    if (isDuplicate) {
      return noStoreJson({ error: "Bu kampüste aynı adlı bir topluluk zaten var." }, { status: 409 });
    }
    console.error("Community creation failed", error);
    return noStoreJson({ error: "Topluluk oluşturulamadı. Yeniden dene." }, { status: 500 });
  }
}
