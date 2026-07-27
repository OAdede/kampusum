import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { getConversationForViewer } from "@/lib/conversation-access";
import { getDemoState, updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, messageInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function parseContext(params: Promise<{ conversationId: string }>) {
  return entityIdSchema.safeParse((await params).conversationId);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const conversationId = await parseContext(params);
  if (!conversationId.success) return noStoreJson({ error: conversationId.error.issues[0]?.message }, { status: 400 });
  const beforeValue = new URL(request.url).searchParams.get("before");
  const before = beforeValue ? entityIdSchema.safeParse(beforeValue) : null;
  if (before && !before.success) return noStoreJson({ error: "Mesaj imleci geçersiz." }, { status: 400 });

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    const state = await getDemoState();
    const connection = state.connections.find((item) => item.conversationId === conversationId.data && item.status === "ACCEPTED" && (item.requesterId === viewer.id || item.recipientId === viewer.id));
    if (!connection) return noStoreJson({ error: "Sohbet bulunamadı." }, { status: 404 });
    const messages = state.messages
      .filter((message) => message.conversationId === conversationId.data)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
      .slice(-100)
      .map((message) => ({
        id: message.id,
        senderId: message.senderId || "deleted-user",
        body: message.deletedAt ? "" : message.body,
        createdAt: message.createdAt,
        read: Boolean(message.readAt),
        deleted: Boolean(message.deletedAt),
      }));
    return noStoreJson({ success: true, demo: true, data: messages, nextCursor: null });
  }

  try {
    const access = await getConversationForViewer(conversationId.data, viewer);
    if (!access) return noStoreJson({ error: "Sohbet bulunamadı." }, { status: 404 });
    const rows = await getPrisma().directMessage.findMany({
      where: { conversationId: access.id },
      orderBy: { createdAt: "desc" },
      take: 101,
      ...(before?.data ? { cursor: { id: before.data }, skip: 1 } : {}),
      select: { id: true, senderId: true, body: true, status: true, readAt: true, deletedAt: true, createdAt: true },
    });
    const hasMore = rows.length > 100;
    const page = hasMore ? rows.slice(0, 100) : rows;
    const nextCursor = hasMore ? page.at(-1)?.id || null : null;
    return noStoreJson({
      success: true,
      data: [...page].reverse().map((message) => ({
        id: message.id,
        senderId: message.senderId || "deleted-user",
        body: message.status === "ACTIVE" && !message.deletedAt ? message.body : "",
        createdAt: message.createdAt.toISOString(),
        read: Boolean(message.readAt),
        deleted: message.status !== "ACTIVE" || Boolean(message.deletedAt),
      })),
      nextCursor,
    });
  } catch (error) {
    console.error("Conversation messages read failed", error);
    return noStoreJson({ error: "Mesajlar yüklenemedi." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const conversationId = await parseContext(params);
  if (!conversationId.success) return noStoreJson({ error: conversationId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:messages:create`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, messageInputSchema);
  if (!parsed.success) return parsed.response;

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    const created = await updateDemoState((state) => {
      const connection = state.connections.find((item) => item.conversationId === conversationId.data && item.status === "ACCEPTED" && (item.requesterId === viewer.id || item.recipientId === viewer.id));
      if (!connection) return null;
      const message = {
        id: `demo-message-${crypto.randomUUID()}`,
        conversationId: conversationId.data,
        senderId: viewer.id,
        body: parsed.data.body,
        readAt: null,
        deletedAt: null,
        createdAt: new Date().toISOString(),
      };
      state.messages.push(message);
      connection.updatedAt = message.createdAt;
      return message;
    });
    if (!created) return noStoreJson({ error: "Sohbet bulunamadı." }, { status: 404 });
    return noStoreJson({ success: true, demo: true, data: { ...created, read: false, deleted: false } }, { status: 201 });
  }

  const prisma = getPrisma();
  try {
    const access = await getConversationForViewer(conversationId.data, viewer);
    if (!access) return noStoreJson({ error: "Mesaj gönderebilmek için aktif bağlantı gerekli." }, { status: 403 });
    const created = await prisma.$transaction(async (tx) => {
      const message = await tx.directMessage.create({
        data: { conversationId: access.id, senderId: viewer.id, body: parsed.data.body },
        select: { id: true, senderId: true, body: true, createdAt: true },
      });
      await tx.conversation.update({ where: { id: access.id }, data: { lastMessageAt: message.createdAt } });
      await tx.notification.create({
        data: {
          userId: access.otherUserId,
          actorId: viewer.id,
          universityId: viewer.university.id,
          type: "NEW_MESSAGE",
          title: "Yeni mesaj",
          body: `${viewer.name}: ${parsed.data.body.slice(0, 120)}`,
          href: `/mesajlar/${access.id}`,
          dedupeKey: `message:${message.id}`,
        },
      });
      return message;
    });
    return noStoreJson({
      success: true,
      data: { id: created.id, senderId: created.senderId, body: created.body, createdAt: created.createdAt.toISOString(), read: false, deleted: false },
    }, { status: 201 });
  } catch (error) {
    console.error("Direct message creation failed", error);
    return noStoreJson({ error: "Mesaj gönderilemedi." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  // Marks the thread read; it takes no body, so the same-origin guard that
  // parseJsonBody applies to POST has to be invoked explicitly here.
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const conversationId = await parseContext(params);
  if (!conversationId.success) return noStoreJson({ error: conversationId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:messages:read`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    const updated = await updateDemoState((state) => {
      const connection = state.connections.find((item) => item.conversationId === conversationId.data && item.status === "ACCEPTED" && (item.requesterId === viewer.id || item.recipientId === viewer.id));
      if (!connection) return -1;
      let count = 0;
      for (const message of state.messages) {
        if (message.conversationId === conversationId.data && message.senderId !== viewer.id && !message.readAt) {
          message.readAt = new Date().toISOString();
          count += 1;
        }
      }
      return count;
    });
    return updated < 0 ? noStoreJson({ error: "Sohbet bulunamadı." }, { status: 404 }) : noStoreJson({ success: true, demo: true, updated });
  }

  const prisma = getPrisma();
  try {
    const access = await getConversationForViewer(conversationId.data, viewer);
    if (!access) return noStoreJson({ error: "Sohbet bulunamadı." }, { status: 404 });
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.directMessage.updateMany({
        where: {
          conversationId: access.id,
          OR: [{ senderId: null }, { senderId: { not: viewer.id } }],
          readAt: null,
          status: "ACTIVE",
        },
        data: { readAt: new Date() },
      });
      await tx.notification.updateMany({
        where: { userId: viewer.id, type: "NEW_MESSAGE", href: `/mesajlar/${access.id}`, readAt: null },
        data: { readAt: new Date() },
      });
      return result.count;
    });
    return noStoreJson({ success: true, updated });
  } catch (error) {
    console.error("Message read mutation failed", error);
    return noStoreJson({ error: "Mesajlar okundu olarak işaretlenemedi." }, { status: 500 });
  }
}
