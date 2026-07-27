import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, replyInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function parseIds(params: Promise<{ postId: string; replyId: string }>) {
  const values = await params;
  return {
    postId: entityIdSchema.safeParse(values.postId),
    replyId: entityIdSchema.safeParse(values.replyId),
  };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ postId: string; replyId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const ids = await parseIds(params);
  if (!ids.postId.success || !ids.replyId.success) return noStoreJson({ error: "Geçersiz yanıt kimliği." }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:replies:update`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, replyInputSchema);
  if (!parsed.success) return parsed.response;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ success: true, demo: true });
  }

  try {
    const reply = await getPrisma().postReply.findFirst({
      where: {
        id: ids.replyId.data,
        postId: ids.postId.data,
        status: "ACTIVE",
        post: {
          status: "ACTIVE",
          ...visibleContentScopeWhere(viewer.university.id),
        },
      },
      select: { authorId: true },
    });
    if (!reply) return noStoreJson({ error: "Yanıt bulunamadı." }, { status: 404 });
    if (reply.authorId !== viewer.id) return noStoreJson({ error: "Yalnızca kendi yanıtını düzenleyebilirsin." }, { status: 403 });
    await getPrisma().postReply.update({
      where: { id: ids.replyId.data },
      data: { content: parsed.data.content },
    });
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Reply update failed", error);
    return noStoreJson({ error: "Yanıt güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ postId: string; replyId: string }> },
) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const ids = await parseIds(params);
  if (!ids.postId.success || !ids.replyId.success) return noStoreJson({ error: "Geçersiz yanıt kimliği." }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:replies:delete`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ success: true, demo: true });
  }

  try {
    const reply = await getPrisma().postReply.findFirst({
      where: {
        id: ids.replyId.data,
        postId: ids.postId.data,
        status: "ACTIVE",
        post: visibleContentScopeWhere(viewer.university.id),
      },
      select: { authorId: true, post: { select: { scope: true } } },
    });
    if (!reply) return noStoreJson({ error: "Yanıt bulunamadı." }, { status: 404 });
    const isModerator = viewer.systemRole === "ADMIN" ||
      (viewer.systemRole === "MODERATOR" && reply.post.scope === "LOCAL");
    if (reply.authorId !== viewer.id && !isModerator) return noStoreJson({ error: "Bu yanıtı kaldıramazsın." }, { status: 403 });

    const replyId = ids.replyId.data;

    await getPrisma().$transaction(async (tx) => {
      await tx.postReply.update({ where: { id: replyId }, data: { status: "REMOVED" } });
      await tx.post.updateMany({ where: { id: ids.postId.data, replyCount: { gt: 0 } }, data: { replyCount: { decrement: 1 } } });
      await tx.notification.deleteMany({ where: { dedupeKey: `post-reply:${replyId}` } });
      if (isModerator && reply.authorId !== viewer.id) {
        await tx.moderationAction.create({
          data: {
            moderatorId: viewer.id,
            universityId: viewer.university.id,
            subjectType: "REPLY",
            subjectId: replyId,
            action: "CONTENT_REMOVED",
            notes: "Moderatör tarafından doğrudan kaldırıldı.",
          },
        });
      }
    });
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Reply delete failed", error);
    return noStoreJson({ error: "Yanıt kaldırılamadı." }, { status: 500 });
  }
}
