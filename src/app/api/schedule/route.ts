import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { scheduleInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Program kaydı için canlı veritabanı gerekli." }, { status: 503 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:schedule:create`, 30, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, scheduleInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    const item = await getPrisma().scheduleItem.create({
      data: {
        userId: viewer.id,
        title: parsed.data.title,
        code: parsed.data.code || null,
        location: parsed.data.location,
        startsAt: new Date(parsed.data.startsAt),
        endsAt: new Date(parsed.data.endsAt),
        kind: parsed.data.kind,
        accent: parsed.data.accent,
      },
      select: { id: true },
    });
    return noStoreJson({ success: true, data: item }, { status: 201 });
  } catch (error) {
    console.error("Schedule creation failed", error);
    return noStoreJson({ error: "Program kaydı eklenemedi." }, { status: 500 });
  }
}
