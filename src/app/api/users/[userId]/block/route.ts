import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { updateDemoState } from "@/lib/demo-store";
import { connectionPairKey } from "@/lib/social-core";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function changeBlock(userIdValue: string, blocked: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const userId = entityIdSchema.safeParse(userIdValue);
  if (!userId.success) return noStoreJson({ error: userId.error.issues[0]?.message }, { status: 400 });
  if (userId.data === viewer.id) return noStoreJson({ error: "Kendini engelleyemezsin." }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:users:block`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    if (blocked && viewer.id === "demo-student") {
      await updateDemoState((state) => {
        const connection = state.connections.find((item) => [item.requesterId, item.recipientId].includes(viewer.id) && [item.requesterId, item.recipientId].includes(userId.data));
        if (!connection) return;
        state.connections = state.connections.filter((item) => item.id !== connection.id);
        if (connection.conversationId) state.messages = state.messages.filter((message) => message.conversationId !== connection.conversationId);
      });
    }
    return noStoreJson({ success: true, demo: true, blocked });
  }

  try {
    const target = await getPrisma().user.findFirst({
      where: { id: userId.data, universityId: viewer.university.id, accountStatus: "ACTIVE" },
      select: { id: true },
    });
    if (!target) return noStoreJson({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    const prisma = getPrisma();
    if (blocked) {
      // Both sides of the connection are the only holders of these notification
      // rows; scope every cleanup to that participant pair so we never delete a
      // bystander's notifications that merely happen to share an href.
      const participantIds = [viewer.id, userId.data];
      await prisma.$transaction(async (tx) => {
        const connection = await tx.connection.findUnique({
          where: { pairKey: connectionPairKey(viewer.id, userId.data) },
          select: { id: true, conversation: { select: { id: true } } },
        });
        await tx.userBlock.upsert({
          where: { blockerId_blockedId: { blockerId: viewer.id, blockedId: userId.data } },
          create: { blockerId: viewer.id, blockedId: userId.data },
          update: {},
        });
        if (connection?.conversation) {
          await tx.notification.deleteMany({
            where: { userId: { in: participantIds }, href: `/mesajlar/${connection.conversation.id}` },
          });
        }
        if (connection) {
          await tx.notification.deleteMany({
            where: {
              userId: { in: participantIds },
              OR: [{ dedupeKey: `connection-request:${connection.id}` }, { dedupeKey: `connection-accepted:${connection.id}` }],
            },
          });
          await tx.connection.delete({ where: { id: connection.id } });
        }
      });
    } else {
      await prisma.userBlock.deleteMany({ where: { blockerId: viewer.id, blockedId: userId.data } });
    }
    return noStoreJson({ success: true, blocked });
  } catch (error) {
    console.error("User block mutation failed", error);
    return noStoreJson({ error: "Engelleme tercihi güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeBlock((await params).userId, true);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeBlock((await params).userId, false);
}
