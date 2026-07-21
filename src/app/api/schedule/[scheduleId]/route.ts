import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ scheduleId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Program kaydı için canlı veritabanı gerekli." }, { status: 503 });
  }

  const scheduleId = entityIdSchema.safeParse((await params).scheduleId);
  if (!scheduleId.success) return noStoreJson({ error: scheduleId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:schedule:delete`, 30, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const deleted = await getPrisma().scheduleItem.deleteMany({
    where: { id: scheduleId.data, userId: viewer.id },
  });
  if (!deleted.count) return noStoreJson({ error: "Program kaydı bulunamadı." }, { status: 404 });
  return noStoreJson({ success: true });
}
