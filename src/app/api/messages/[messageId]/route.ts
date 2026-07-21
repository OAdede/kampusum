import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ messageId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const messageId = entityIdSchema.safeParse((await params).messageId);
  if (!messageId.success) return noStoreJson({ error: messageId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:messages:delete`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    const removed = await updateDemoState((state) => {
      const message = state.messages.find((item) => item.id === messageId.data && item.senderId === viewer.id && !item.deletedAt);
      if (!message) return false;
      message.body = "";
      message.deletedAt = new Date().toISOString();
      return true;
    });
    return removed ? noStoreJson({ success: true, demo: true }) : noStoreJson({ error: "Mesaj bulunamadı." }, { status: 404 });
  }

  const prisma = getPrisma();
  try {
    const message = await prisma.directMessage.findFirst({
      where: {
        id: messageId.data,
        senderId: viewer.id,
        status: "ACTIVE",
        conversation: {
          universityId: viewer.university.id,
          connection: { status: "ACCEPTED", OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }] },
        },
      },
      select: { id: true },
    });
    if (!message) return noStoreJson({ error: "Mesaj bulunamadı." }, { status: 404 });
    await prisma.$transaction([
      prisma.directMessage.update({ where: { id: message.id }, data: { body: "", status: "REMOVED", deletedAt: new Date() } }),
      prisma.notification.deleteMany({ where: { dedupeKey: `message:${message.id}` } }),
    ]);
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Message delete failed", error);
    return noStoreJson({ error: "Mesaj silinemedi." }, { status: 500 });
  }
}
