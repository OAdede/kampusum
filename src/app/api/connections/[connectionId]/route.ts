import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { connectionActionSchema, entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ connectionId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const connectionId = entityIdSchema.safeParse((await params).connectionId);
  if (!connectionId.success) return noStoreJson({ error: connectionId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:connections:respond`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, connectionActionSchema);
  if (!parsed.success) return parsed.response;

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    const result = await updateDemoState((state) => {
      const connection = state.connections.find((item) => item.id === connectionId.data);
      if (!connection || connection.recipientId !== viewer.id || connection.status !== "PENDING") return null;
      connection.status = parsed.data.action === "ACCEPT" ? "ACCEPTED" : "DECLINED";
      connection.conversationId = parsed.data.action === "ACCEPT" ? `demo-conversation-${crypto.randomUUID()}` : null;
      connection.updatedAt = new Date().toISOString();
      return connection;
    });
    if (!result) return noStoreJson({ error: "Bekleyen bağlantı isteği bulunamadı." }, { status: 404 });
    return noStoreJson({ success: true, demo: true, data: result });
  }

  const prisma = getPrisma();
  try {
    const connection = await prisma.connection.findFirst({
      where: { id: connectionId.data, universityId: viewer.university.id, recipientId: viewer.id, status: "PENDING" },
      select: { id: true, requesterId: true },
    });
    if (!connection) return noStoreJson({ error: "Bekleyen bağlantı isteği bulunamadı." }, { status: 404 });
    const blocked = await prisma.userBlock.findFirst({
      where: { OR: [{ blockerId: viewer.id, blockedId: connection.requesterId }, { blockerId: connection.requesterId, blockedId: viewer.id }] },
      select: { blockerId: true },
    });
    if (blocked) return noStoreJson({ error: "Bu bağlantı isteği artık kullanılamıyor." }, { status: 403 });

    if (parsed.data.action === "DECLINE") {
      await prisma.$transaction([
        prisma.connection.update({ where: { id: connection.id }, data: { status: "DECLINED", respondedAt: new Date() } }),
        prisma.notification.deleteMany({ where: { dedupeKey: `connection-request:${connection.id}` } }),
      ]);
      return noStoreJson({ success: true, data: { status: "DECLINED" } });
    }

    const result = await prisma.$transaction(async (tx) => {
      const accepted = await tx.connection.update({
        where: { id: connection.id },
        data: { status: "ACCEPTED", respondedAt: new Date() },
      });
      const conversation = await tx.conversation.upsert({
        where: { connectionId: accepted.id },
        create: { connectionId: accepted.id, universityId: viewer.university.id },
        update: {},
      });
      await tx.notification.deleteMany({ where: { dedupeKey: `connection-request:${connection.id}` } });
      await tx.notification.create({
        data: {
          userId: connection.requesterId,
          actorId: viewer.id,
          universityId: viewer.university.id,
          type: "CONNECTION_ACCEPTED",
          title: "Bağlantı isteğin kabul edildi",
          body: `${viewer.name} artık kampüs bağlantın.`,
          href: `/mesajlar/${conversation.id}`,
          dedupeKey: `connection-accepted:${connection.id}`,
        },
      });
      return { connection: accepted, conversation };
    });
    return noStoreJson({ success: true, data: { status: result.connection.status, conversationId: result.conversation.id } });
  } catch (error) {
    console.error("Connection response failed", error);
    return noStoreJson({ error: "Bağlantı isteği güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ connectionId: string }> },
) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const connectionId = entityIdSchema.safeParse((await params).connectionId);
  if (!connectionId.success) return noStoreJson({ error: connectionId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:connections:delete`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    const removed = await updateDemoState((state) => {
      const index = state.connections.findIndex((item) => item.id === connectionId.data && (item.requesterId === viewer.id || item.recipientId === viewer.id));
      if (index < 0) return false;
      const [connection] = state.connections.splice(index, 1);
      if (connection?.conversationId) state.messages = state.messages.filter((message) => message.conversationId !== connection.conversationId);
      return true;
    });
    return removed ? noStoreJson({ success: true, demo: true }) : noStoreJson({ error: "Bağlantı bulunamadı." }, { status: 404 });
  }

  const prisma = getPrisma();
  try {
    const connection = await prisma.connection.findFirst({
      where: {
        id: connectionId.data,
        universityId: viewer.university.id,
        OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }],
      },
      select: { id: true, requesterId: true, recipientId: true, status: true, conversation: { select: { id: true } } },
    });
    if (!connection) return noStoreJson({ error: "Bağlantı bulunamadı." }, { status: 404 });
    if (connection.status === "PENDING" && connection.requesterId !== viewer.id) {
      return noStoreJson({ error: "Gelen isteği kabul edebilir veya reddedebilirsin." }, { status: 403 });
    }
    // Only the two participants hold these rows; scope every cleanup to that
    // pair so a shared href/dedupe key can never delete a third party's rows.
    const participantIds = [connection.requesterId, connection.recipientId];
    await prisma.$transaction(async (tx) => {
      if (connection.conversation) {
        await tx.notification.deleteMany({
          where: { userId: { in: participantIds }, href: `/mesajlar/${connection.conversation.id}` },
        });
      }
      await tx.notification.deleteMany({
        where: {
          userId: { in: participantIds },
          OR: [{ dedupeKey: `connection-request:${connection.id}` }, { dedupeKey: `connection-accepted:${connection.id}` }],
        },
      });
      await tx.connection.delete({ where: { id: connection.id } });
    });
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Connection delete failed", error);
    return noStoreJson({ error: "Bağlantı kaldırılamadı." }, { status: 500 });
  }
}
