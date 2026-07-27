import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { requireCampusModeratorViewer } from "@/lib/access-control";
import { evidenceAuthorScopeWhere } from "@/lib/moderation-core";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { revokeStoredObject } from "@/lib/stored-objects";
import { moderationInputSchema } from "@/lib/validators";

export async function PATCH(request: Request) {
  const viewer = await requireCampusModeratorViewer();
  if (!viewer) {
    return noStoreJson({ error: "Moderatör yetkisi gerekli." }, { status: 403 });
  }
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Moderasyon için canlı veritabanı gerekli." }, { status: 503 });
  }
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:reports`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, moderationInputSchema);
  if (!parsed.success) return parsed.response;

  const prisma = getPrisma();
  const report = await prisma.contentReport.findFirst({
    where: {
      id: parsed.data.reportId,
      ...(viewer.systemRole === "ADMIN" ? {} : { universityId: viewer.university.id }),
    },
    select: {
      id: true,
      universityId: true,
      reporterId: true,
      subjectType: true,
      subjectId: true,
      status: true,
      evidence: { select: { authorId: true } },
    },
  });
  if (!report) return noStoreJson({ error: "Bildirim kaydı bulunamadı." }, { status: 404 });
  if (!["OPEN", "REVIEWED"].includes(report.status) && parsed.data.action !== "RESTORE") {
    return noStoreJson({ error: "Bu bildirim daha önce sonuçlandırılmış." }, { status: 409 });
  }
  if (report.subjectType === "USER" && !["DISMISS", "SUSPEND"].includes(parsed.data.action)) {
    return noStoreJson({ error: "Profil bildiriminde yalnızca ihlal yok veya hesabı kısıtla kararı verilebilir." }, { status: 400 });
  }
  const reportUniversityId = report.universityId;

  const subjectScopeWhere = viewer.systemRole === "ADMIN"
    ? {
        OR: [
          { scope: "LOCAL" as const, universityId: reportUniversityId },
          { scope: "GLOBAL" as const, universityId: null },
        ],
      }
    : { scope: "LOCAL" as const, universityId: reportUniversityId };
  const subjectWhere = { id: report.subjectId, ...subjectScopeWhere };
  let owner: { id: string; role: "STUDENT" | "MODERATOR" | "ADMIN" } | null = null;
  let subjectExists = false;
  let subjectStoredObjectId: string | null = null;
  if (report.subjectType === "POST") {
    const value = await prisma.post.findFirst({ where: subjectWhere, select: { storedObjectId: true, author: { select: { id: true, role: true } } } });
    owner = value?.author || null;
    subjectStoredObjectId = value?.storedObjectId || null;
    subjectExists = Boolean(value);
  } else if (report.subjectType === "REPLY") {
    const value = await prisma.postReply.findFirst({
      where: {
        id: report.subjectId,
        post: subjectScopeWhere,
      },
      select: { author: { select: { id: true, role: true } } },
    });
    owner = value?.author || null;
    subjectExists = Boolean(value);
  } else if (report.subjectType === "RESOURCE") {
    const value = await prisma.resource.findFirst({ where: subjectWhere, select: { storedObjectId: true, owner: { select: { id: true, role: true } } } });
    owner = value?.owner || null;
    subjectStoredObjectId = value?.storedObjectId || null;
    subjectExists = Boolean(value);
  } else if (report.subjectType === "EVENT") {
    const value = await prisma.event.findFirst({ where: subjectWhere, select: { createdBy: { select: { id: true, role: true } } } });
    owner = value?.createdBy || null;
    subjectExists = Boolean(value);
  } else if (report.subjectType === "COMMUNITY") {
    const value = await prisma.community.findFirst({ where: { id: report.subjectId, universityId: reportUniversityId }, select: { createdBy: { select: { id: true, role: true } } } });
    owner = value?.createdBy || null;
    subjectExists = Boolean(value);
  } else if (report.subjectType === "MESSAGE") {
    const value = await prisma.directMessage.findFirst({
      where: { id: report.subjectId, conversation: { universityId: reportUniversityId } },
      select: { sender: { select: { id: true, role: true } } },
    });
    owner = value?.sender || null;
    subjectExists = Boolean(value);
  } else {
    owner = await prisma.user.findFirst({ where: { id: report.subjectId, universityId: reportUniversityId }, select: { id: true, role: true } });
    subjectExists = Boolean(owner);
  }

  // Evidence snapshots survive content deletion, so they are the only way to
  // resolve an owner for a subject row that is gone. The author id inside a
  // snapshot is not tenant-checked at capture time (GLOBAL content and later
  // campus changes can point outside the report's university), so re-apply the
  // same scope the live subject lookups use: a non-admin moderator may only act
  // on an account inside the report's own university.
  if (!owner && report.evidence?.authorId) {
    owner = await prisma.user.findFirst({
      where: {
        id: report.evidence.authorId,
        ...evidenceAuthorScopeWhere(reportUniversityId, viewer.systemRole === "ADMIN"),
      },
      select: { id: true, role: true },
    });
  }

  if (!owner && parsed.data.action !== "DISMISS") {
    return noStoreJson({ error: report.subjectType === "USER" ? "İncelenecek profil artık bulunmuyor." : "İncelenecek içerik artık bulunmuyor." }, { status: 404 });
  }

  const ownerId = owner?.id || null;
  const ownerRole = owner?.role || null;
  if (parsed.data.action === "SUSPEND") {
    if (!ownerId) return noStoreJson({ error: "Kısıtlanacak içerik sahibi bulunamadı." }, { status: 404 });
    if (ownerId === viewer.id) return noStoreJson({ error: "Kendi hesabını kısıtlayamazsın." }, { status: 400 });
    if (ownerRole !== "STUDENT" && viewer.systemRole !== "ADMIN") {
      return noStoreJson({ error: "Moderatör veya yönetici hesabını yalnızca yönetici kısıtlayabilir." }, { status: 403 });
    }
  }
  const contentStatus = report.subjectType === "USER"
    ? null
    : parsed.data.action === "HIDE"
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
      if (contentStatus && subjectExists) {
        if (contentStatus === "REMOVED") {
          await revokeStoredObject(tx, subjectStoredObjectId);
        }
        if (report.subjectType === "POST") {
          await tx.post.update({
            where: { id: report.subjectId },
            data: {
              status: contentStatus,
              ...(contentStatus === "REMOVED" ? { imageUrl: null } : {}),
            },
          });
        } else if (report.subjectType === "REPLY") {
          await tx.postReply.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        } else if (report.subjectType === "RESOURCE") {
          await tx.resource.update({
            where: { id: report.subjectId },
            data: {
              status: contentStatus,
              ...(contentStatus === "REMOVED" ? { fileUrl: null } : {}),
            },
          });
        } else if (report.subjectType === "EVENT") {
          await tx.event.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        } else if (report.subjectType === "COMMUNITY") {
          await tx.community.update({ where: { id: report.subjectId }, data: { status: contentStatus } });
        } else if (report.subjectType === "MESSAGE") {
          await tx.directMessage.update({
            where: { id: report.subjectId },
            data: {
              status: contentStatus,
              ...(contentStatus === "REMOVED" ? { body: "", deletedAt: new Date() } : {}),
            },
          });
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
        // Revoke every live database session in the same transaction as the
        // status change so the suspension takes effect on the owner's next
        // request instead of lasting until their current cookie expires.
        await tx.session.deleteMany({ where: { userId: ownerId } });
      }

      await tx.contentReport.update({
        where: { id: report.id },
        data: {
          status: parsed.data.action === "DISMISS" ? "DISMISSED" : "RESOLVED",
          resolution: parsed.data.notes || (parsed.data.action === "DISMISS" ? "İhlal bulunamadı." : report.subjectType === "USER" ? "Profil için hesap kısıtlaması uygulandı." : "İçerik için moderasyon işlemi uygulandı."),
          resolvedAt: new Date(),
        },
      });
      await tx.moderationAction.create({
        data: {
          moderatorId: viewer.id,
          universityId: reportUniversityId,
          reportId: report.id,
          subjectType: report.subjectType,
          subjectId: report.subjectId,
          action: moderationAction,
          notes: parsed.data.notes || null,
        },
      });
      await recordAdminAuditEvent(tx, {
        action: "MODERATION_ACTION",
        actorId: viewer.id,
        actorLabel: viewer.name,
        title: parsed.data.action === "DISMISS" ? "Bildirimi ihlal yok diyerek kapattı" : "Moderasyon kararı uyguladı",
        detail: `${report.subjectType} · ${moderationAction}`,
        subjectType: report.subjectType,
        subjectId: report.subjectId,
        subjectLabel: report.subjectType,
        universityId: reportUniversityId,
        metadata: { reportId: report.id, action: moderationAction },
      });

      const recipients = new Set([report.reporterId, ownerId].filter((id): id is string => Boolean(id && id !== viewer.id)));
      if (recipients.size) {
        await tx.notification.createMany({
          data: [...recipients].map((userId) => ({
            userId,
            actorId: viewer.id,
            universityId: reportUniversityId,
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
