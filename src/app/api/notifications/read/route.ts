import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { notificationReadSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function PATCH(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });

  const rateLimit = await checkRateLimit(`${viewer.id}:notifications:read`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const parsed = await parseJsonBody(request, notificationReadSchema);
  if (!parsed.success) return parsed.response;

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ success: true, updated: 0 });
  }

  try {
    const result = await getPrisma().notification.updateMany({
      where: {
        userId: viewer.id,
        readAt: null,
        ...(parsed.data.all ? {} : { id: { in: parsed.data.ids } }),
      },
      data: { readAt: new Date() },
    });
    return noStoreJson({ success: true, updated: result.count });
  } catch (error) {
    console.error("Notification read mutation failed", error);
    return noStoreJson({ error: "Bildirimler güncellenemedi." }, { status: 500 });
  }
}
