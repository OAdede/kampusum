import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { demoCampusPeople } from "@/lib/campus-people";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { canRetryDeclinedConnection, connectionPairKey } from "@/lib/social-core";
import { connectionRequestSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const rateLimit = await checkRateLimit(`${viewer.id}:connections:create`, 12, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, connectionRequestSchema);
  if (!parsed.success) return parsed.response;
  if (parsed.data.userId === viewer.id) return noStoreJson({ error: "Kendine bağlantı isteği gönderemezsin." }, { status: 400 });

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    if (viewer.id !== "demo-student" || !demoCampusPeople.some((person) => person.id === parsed.data.userId)) {
      return noStoreJson({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }
    const result = await updateDemoState((state) => {
      const existing = state.connections.find((item) =>
        [item.requesterId, item.recipientId].includes(viewer.id) &&
        [item.requesterId, item.recipientId].includes(parsed.data.userId),
      );
      if (existing?.status === "PENDING" || existing?.status === "ACCEPTED") return { existing };
      if (existing?.status === "DECLINED" && !canRetryDeclinedConnection(new Date(existing.updatedAt))) return { retryBlocked: true };
      if (existing) {
        existing.requesterId = viewer.id;
        existing.recipientId = parsed.data.userId;
        existing.status = "PENDING";
        existing.conversationId = null;
        existing.updatedAt = new Date().toISOString();
        return { created: existing };
      }
      const created = {
        id: `demo-connection-${crypto.randomUUID()}`,
        requesterId: viewer.id,
        recipientId: parsed.data.userId,
        status: "PENDING" as const,
        conversationId: null,
        updatedAt: new Date().toISOString(),
      };
      state.connections.push(created);
      return { created };
    });
    if (result.existing) return noStoreJson({ error: result.existing.status === "ACCEPTED" ? "Zaten bağlantıdasınız." : "Bağlantı isteği zaten bekliyor." }, { status: 409 });
    if (result.retryBlocked) return noStoreJson({ error: "Reddedilen bir isteği yeniden göndermeden önce biraz beklemelisin." }, { status: 409 });
    if (!result.created) return noStoreJson({ error: "Bağlantı isteği oluşturulamadı." }, { status: 500 });
    return noStoreJson({ success: true, demo: true, data: result.created }, { status: 201 });
  }

  const prisma = getPrisma();
  try {
    const target = await prisma.user.findFirst({
      where: {
        id: parsed.data.userId,
        role: { not: "ADMIN" },
        universityId: viewer.university.id,
        accountStatus: "ACTIVE",
        onboardingCompletedAt: { not: null },
        blocksCreated: { none: { blockedId: viewer.id } },
        blocksReceived: { none: { blockerId: viewer.id } },
      },
      select: { id: true, name: true },
    });
    if (!target) return noStoreJson({ error: "Kullanıcı bulunamadı veya bağlantı isteği alamıyor." }, { status: 404 });

    const pairKey = connectionPairKey(viewer.id, target.id);
    const existing = await prisma.connection.findUnique({ where: { pairKey } });
    if (existing?.status === "ACCEPTED") return noStoreJson({ error: "Zaten bağlantıdasınız." }, { status: 409 });
    if (existing?.status === "PENDING") return noStoreJson({ error: "Bu bağlantı isteği zaten bekliyor." }, { status: 409 });
    if (existing?.status === "DECLINED" && !canRetryDeclinedConnection(existing.updatedAt)) {
      return noStoreJson({ error: "Reddedilen bir isteği yeniden göndermeden önce biraz beklemelisin." }, { status: 409 });
    }

    const connection = await prisma.$transaction(async (tx) => {
      const saved = existing
        ? await tx.connection.update({
            where: { id: existing.id },
            data: { requesterId: viewer.id, recipientId: target.id, status: "PENDING", respondedAt: null },
          })
        : await tx.connection.create({
            data: { universityId: viewer.university.id, requesterId: viewer.id, recipientId: target.id, pairKey },
          });
      await tx.notification.upsert({
        where: { dedupeKey: `connection-request:${saved.id}` },
        create: {
          userId: target.id,
          actorId: viewer.id,
          universityId: viewer.university.id,
          type: "CONNECTION_REQUEST",
          title: "Yeni bağlantı isteği",
          body: `${viewer.name} seninle kampüs bağlantısı kurmak istiyor.`,
          href: "/baglantilar",
          dedupeKey: `connection-request:${saved.id}`,
        },
        update: {
          userId: target.id,
          actorId: viewer.id,
          title: "Yeni bağlantı isteği",
          body: `${viewer.name} seninle kampüs bağlantısı kurmak istiyor.`,
          href: "/baglantilar",
          readAt: null,
          createdAt: new Date(),
        },
      });
      return saved;
    });
    return noStoreJson({ success: true, data: { id: connection.id, status: connection.status } }, { status: 201 });
  } catch (error) {
    console.error("Connection request failed", error);
    return noStoreJson({ error: "Bağlantı isteği gönderilemedi." }, { status: 500 });
  }
}
