import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { getFeedPageData } from "@/lib/campus-data";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusExperienceViewer } from "@/lib/viewer";

export async function GET(request: Request) {
  const viewer = await requireCampusExperienceViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });

  const rateLimit = await checkRateLimit(`${viewer.id}:feed:read`, 120, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const cursorValue = new URL(request.url).searchParams.get("cursor");
  const cursor = cursorValue ? entityIdSchema.safeParse(cursorValue) : null;
  if (cursor && !cursor.success) {
    return noStoreJson({ error: "Akış imleci geçersiz." }, { status: 400 });
  }

  try {
    const data = await getFeedPageData({ cursor: cursor?.data, limit: 20 });
    return noStoreJson({ success: true, data });
  } catch (error) {
    console.error("Feed pagination failed", error);
    return noStoreJson({ error: "Akışın devamı yüklenemedi." }, { status: 500 });
  }
}
