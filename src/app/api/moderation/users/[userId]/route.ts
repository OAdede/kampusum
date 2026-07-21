import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { requireCampusModeratorViewer } from "@/lib/access-control";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, userModerationInputSchema } from "@/lib/validators";

export async function PATCH(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const viewer = await requireCampusModeratorViewer();
  if (!viewer) {
    return noStoreJson({ error: "Moderatör yetkisi gerekli." }, { status: 403 });
  }
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Moderasyon için canlı veritabanı gerekli." }, { status: 503 });
  }
  const userId = entityIdSchema.safeParse((await params).userId);
  if (!userId.success) return noStoreJson({ error: "Geçersiz kullanıcı kimliği." }, { status: 400 });
  const parsed = await parseJsonBody(request, userModerationInputSchema);
  if (!parsed.success) return parsed.response;
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:users`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const prisma = getPrisma();
  const target = await prisma.user.findFirst({
    where: {
      id: userId.data,
      ...(viewer.systemRole === "ADMIN" ? {} : { universityId: viewer.university.id }),
    },
    select: { id: true, universityId: true, role: true, accountStatus: true },
  });
  if (!target?.universityId) return noStoreJson({ error: "Kampüs kullanıcısı bulunamadı." }, { status: 404 });
  const targetUniversityId = target.universityId;
  if (target.role !== "STUDENT" && viewer.systemRole !== "ADMIN") {
    return noStoreJson({ error: "Moderatör veya yönetici hesabını yalnızca yönetici geri açabilir." }, { status: 403 });
  }
  if (target.accountStatus === "ACTIVE") {
    return noStoreJson({ error: "Bu hesap zaten aktif." }, { status: 409 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: { accountStatus: "ACTIVE", suspendedAt: null, suspensionReason: null },
      });
      await tx.moderationAction.create({
        data: {
          moderatorId: viewer.id,
          universityId: targetUniversityId,
          subjectType: "USER",
          subjectId: target.id,
          action: "USER_RESTORED",
          notes: parsed.data.notes || "Hesap erişimi yeniden açıldı.",
        },
      });
      await recordAdminAuditEvent(tx, {
        action: "MODERATION_ACTION",
        actorId: viewer.id,
        actorLabel: viewer.name,
        title: "Kullanıcı hesabını yeniden açtı",
        detail: "USER · USER_RESTORED",
        subjectType: "USER",
        subjectId: target.id,
        subjectLabel: "Kullanıcı hesabı",
        universityId: targetUniversityId,
        metadata: { action: "USER_RESTORED" },
      });
      await tx.notification.create({
        data: {
          userId: target.id,
          actorId: viewer.id,
          universityId: targetUniversityId,
          type: "MODERATION",
          title: "Hesap erişimi yeniden açıldı",
          body: parsed.data.notes || "İnceleme sonucunda Kampüsüm hesabın yeniden kullanıma açıldı.",
          href: "/dashboard",
          dedupeKey: `account-restored:${target.id}:${Date.now()}`,
        },
      });
    });
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("User moderation restore failed", error);
    return noStoreJson({ error: "Hesap erişimi yeniden açılamadı." }, { status: 500 });
  }
}

