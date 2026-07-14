import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { moderationInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function PATCH(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer || viewer.systemRole === "STUDENT") {
    return noStoreJson({ error: "Moderatör yetkisi gerekli." }, { status: 403 });
  }
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Moderasyon için canlı veritabanı gerekli." }, { status: 503 });
  }
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:reports`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, moderationInputSchema);
  if (!parsed.success) return parsed.response;

  const prisma = getPrisma();
  const report = await prisma.contentReport.findFirst({
    where: { id: parsed.data.reportId, universityId: viewer.university.id },
    select: {
      id: true,
      reporterId: true,
      subjectType: true,
      subjectId: true,
      status: true,
    },
  });
  if (!report) return noStoreJson({ error: "Bildirim kaydı bulunamadı." }, { status: 404 });
  if (!["OPEN", "REVIEWED"].includes(report.status) && parsed.data.action !== "RESTORE") {
    return noStoreJson({ error: "Bu bildirim daha önce sonuçlandırılmış." }, { status: 409 });
  }

  const subjectWhere = { id: report.subjectId, universityId: viewer.university.id };
  const subject = report.subjectType === "POST"
    ? await prisma.post.findFirst({ where: subjectWhere, select: { authorId: true, author: { select: { role: true } } } })
    : report.subjectType === "REPLY"
      ? await prisma.postReply.findFirst({
          where: { id: report.subjectId, post: { universityId: viewer.university.id } },
          select: { authorId: true, author: { select: { role: true } } },
        })
      : report.subjectType === "RESOURCE"
        ? await prisma.resource.findFirst({ where: subjectWhere, select: { ownerId: true, owner: { select: { role: true } } } })
        : report.subjectType === "EVENT"
          ? await prisma.event.findFirst({ where: subjectWhere, select: { createdById: true, createdBy: { select: { role: true } } } })
          : await prisma.community.findFirst({ where: subjectWhere, select: { createdById: true, createdBy: { select: { role: true } } } });

  if (!subject && parsed.data.action !== "DISMISS") {
    return noStoreJson({ error: "İncelenecek içerik artık bulunmuyor." }, { status: 404 });
  }

  const ownerId = subject
    ? "authorId" in subject
      ? subject.authorId
      : "ownerId" in subject
        ? subject.ownerId
        : subject.createdById
    : null;
  const ownerRole = subject
    ? "author" in subject
      ? subject.author.role
      : "owner" in subject
        ? subject.owner.role
        : subject.createdBy?.role
    : null;
  if (parsed.data.action === "SUSPEND") {
    if (!ownerId) return noStoreJson({ error: "Kısıtlanacak içerik sahibi bulunamadı." }, { status: 404 });
    if (ownerId === viewer.id) return noStoreJson({ error: "Kendi hesabını kısıtlayamazsın." }, { status: 400 });
    if (ownerRole !== "STUDENT" && viewer.systemRole !== "ADMIN") {
      return noStoreJson({ error: "Moderatör veya yönetici hesabını yalnızca yönetici kısıtlayabilir." }, { status: 403 });
    }
  }
  const contentStatus = parsed.data.action === "HIDE"
    ? "HIDDEN"
    : parsed.data.action === "REMOVE"
      ? "REMOVED"
      : parsed.data.action === "RESTORE"
        ? "ACTIVE"
        : parsed.data.action === "SUSPEND"
          ? "REMOVED"
        : null;
  const moderationAction = parsed.data.action === "DISMISS"
    ? "REPORT_DISMISSED"
    : parsed.data.action === "HIDE"
      ? "CONTENT_HIDDEN"
      : parsed.data.action === "REMOVE"
        ? "CONTENT_REMOVED"
        : parsed.data.action === "RESTORE"
          ? "CONTENT_RESTORED"
          : "USER_SUSPENDED";

  try {
    await prisma.$transaction(async (tx) => {
      if (contentStatus) {
        if (report.subjectType === "POST") {
          await tx.post.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        } else if (report.subjectType === "REPLY") {
          await tx.postReply.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        } else if (report.subjectType === "RESOURCE") {
          await tx.resource.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        } else if (report.subjectType === "EVENT") {
          await tx.event.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        } else {
          await tx.community.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        }
      }

      if (parsed.data.action === "SUSPEND" && ownerId) {
        await tx.user.update({
          where: { id: ownerId },
          data: {
            accountStatus: "SUSPENDED",
            suspendedAt: new Date(),
            suspensionReason: parsed.data.notes,
          },
        });
      }

      await tx.contentReport.update({
        where: { id: report.id },
        data: {
          status: parsed.data.action === "DISMISS" ? "DISMISSED" : "RESOLVED",
          resolution: parsed.data.notes || (parsed.data.action === "DISMISS" ? "İhlal bulunamadı." : "İçerik için moderasyon işlemi uygulandı."),
          resolvedAt: new Date(),
        },
      });
      await tx.moderationAction.create({
        data: {
          moderatorId: viewer.id,
          universityId: viewer.university.id,
          reportId: report.id,
          subjectType: report.subjectType,
          subjectId: report.subjectId,
          action: moderationAction,
          notes: parsed.data.notes || null,
        },
      });

      const recipients = new Set([report.reporterId, ownerId].filter((id): id is string => Boolean(id && id !== viewer.id)));
      if (recipients.size) {
        await tx.notification.createMany({
          data: [...recipients].map((userId) => ({
            userId,
            actorId: viewer.id,
            universityId: viewer.university.id,
            type: "MODERATION" as const,
            title: parsed.data.action === "DISMISS" ? "Bildirim incelendi" : parsed.data.action === "SUSPEND" ? "Hesap erişimi sınırlandı" : "Moderasyon işlemi tamamlandı",
            body: parsed.data.action === "DISMISS"
              ? "İnceleme sonucunda içerikte topluluk kuralı ihlali bulunmadı."
              : parsed.data.action === "SUSPEND"
                ? "Topluluk güvenliği incelemesi sonucunda hesap erişimi sınırlandı."
                : `İçerik için ${parsed.data.action === "HIDE" ? "geçici gizleme" : parsed.data.action === "REMOVE" ? "kaldırma" : "geri yükleme"} işlemi uygulandı.`,
            href: "/topluluk-kurallari",
            dedupeKey: `moderation:${report.id}:${parsed.data.action}:${userId}`,
          })),
          skipDuplicates: true,
        });
      }
    });
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Moderation report action failed", error);
    return noStoreJson({ error: "Moderasyon işlemi tamamlanamadı." }, { status: 500 });
  }
}
