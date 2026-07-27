import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { communityInputSchema, entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function parseCommunityId(params: Promise<{ communityId: string }>) {
  return entityIdSchema.safeParse((await params).communityId);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ communityId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const communityId = await parseCommunityId(params);
  if (!communityId.success) return noStoreJson({ error: communityId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:communities:update`, 10, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, communityInputSchema);
  if (!parsed.success) return parsed.response;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ success: true, demo: true });

  try {
    const community = await getPrisma().community.findFirst({
      where: { id: communityId.data, universityId: viewer.university.id, status: "ACTIVE" },
      select: { createdById: true },
    });
    if (!community) return noStoreJson({ error: "Topluluk bulunamadı." }, { status: 404 });
    if (community.createdById !== viewer.id) return noStoreJson({ error: "Yalnızca kurduğun topluluğu düzenleyebilirsin." }, { status: 403 });
    await getPrisma().$transaction(async (tx) => {
      await tx.community.update({ where: { id: communityId.data }, data: parsed.data });
      await recordAdminAuditEvent(tx, {
        action: "COMMUNITY_UPDATED",
        actorId: viewer.id,
        actorLabel: viewer.name,
        title: "Topluluğunu güncelledi",
        detail: parsed.data.name,
        subjectType: "COMMUNITY",
        subjectId: communityId.data,
        subjectLabel: parsed.data.name,
        universityId: viewer.university.id,
      });
    });
    return noStoreJson({ success: true });
  } catch (error) {
    const duplicate = isUniqueConstraintError(error);
    if (duplicate) return noStoreJson({ error: "Bu kampüste aynı adlı bir topluluk var." }, { status: 409 });
    console.error("Community update failed", error);
    return noStoreJson({ error: "Topluluk güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ communityId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const communityId = await parseCommunityId(params);
  if (!communityId.success) return noStoreJson({ error: communityId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:communities:delete`, 6, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ success: true, demo: true });

  try {
    const community = await getPrisma().community.findFirst({
      where: { id: communityId.data, universityId: viewer.university.id, status: "ACTIVE" },
      select: {
        name: true,
        createdById: true,
        members: { select: { userId: true } },
      },
    });
    if (!community) return noStoreJson({ error: "Topluluk bulunamadı." }, { status: 404 });
    const isModerator = viewer.systemRole !== "STUDENT";
    if (community.createdById !== viewer.id && !isModerator) return noStoreJson({ error: "Bu topluluğu kaldıramazsın." }, { status: 403 });

    await getPrisma().$transaction(async (tx) => {
      await tx.community.update({ where: { id: communityId.data }, data: { status: "REMOVED" } });
      const recipients = community.members.filter((member) => member.userId !== viewer.id);
      if (recipients.length) {
        await tx.notification.createMany({
          data: recipients.map((member) => ({
            userId: member.userId,
            actorId: viewer.id,
            universityId: viewer.university.id,
            type: "SYSTEM" as const,
            title: "Topluluk kapatıldı",
            body: `${community.name} topluluğu artık yayında değil.`,
            href: "/topluluklar",
            dedupeKey: `community-removed:${communityId.data}:${member.userId}`,
          })),
          skipDuplicates: true,
        });
      }
      if (isModerator && community.createdById !== viewer.id) {
        await tx.moderationAction.create({
          data: {
            moderatorId: viewer.id,
            universityId: viewer.university.id,
            subjectType: "COMMUNITY",
            subjectId: communityId.data,
            action: "CONTENT_REMOVED",
            notes: "Moderatör tarafından doğrudan kaldırıldı.",
          },
        });
      }
      await recordAdminAuditEvent(tx, {
        action: "COMMUNITY_REMOVED",
        actorId: viewer.id,
        actorLabel: viewer.name,
        title: isModerator && community.createdById !== viewer.id ? "Topluluğu moderasyonla kaldırdı" : "Topluluğunu kapattı",
        detail: community.name,
        subjectType: "COMMUNITY",
        subjectId: communityId.data,
        subjectLabel: community.name,
        universityId: viewer.university.id,
      });
    });
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Community delete failed", error);
    return noStoreJson({ error: "Topluluk kaldırılamadı." }, { status: 500 });
  }
}
