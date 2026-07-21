import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { revokeStoredObject } from "@/lib/stored-objects";
import { entityIdSchema, postInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function parsePostId(params: Promise<{ postId: string }>) {
  return entityIdSchema.safeParse((await params).postId);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const postId = await parsePostId(params);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:posts:update`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, postInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const post = await getPrisma().post.findFirst({
        where: { id: postId.data, universityId: viewer.university.id, status: "ACTIVE" },
        select: { authorId: true },
      });
      if (!post) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
      if (post.authorId !== viewer.id) {
        return noStoreJson({ error: "Yalnızca kendi gönderini düzenleyebilirsin." }, { status: 403 });
      }
      await getPrisma().$transaction(async (tx) => {
        await tx.post.update({
          where: { id: postId.data },
          data: {
            content: parsed.data.content,
            type: parsed.data.type,
            tags: parsed.data.tags,
          },
        });
        await recordAdminAuditEvent(tx, {
          action: "POST_UPDATED",
          actorId: viewer.id,
          actorLabel: viewer.name,
          title: "Paylaşımını düzenledi",
          detail: parsed.data.type,
          subjectType: "POST",
          subjectId: postId.data,
          subjectLabel: "Paylaşım",
          universityId: viewer.university.id,
        });
      });
    } else {
      const found = await updateDemoState((state) => {
        const post = state.posts.find((item) => item.id === postId.data);
        if (!post) return false;
        post.content = parsed.data.content;
        post.tags = parsed.data.tags;
        post.imageUrl = parsed.data.imageUrl;
        post.kind = parsed.data.type === "QUESTION" ? "Soru" : parsed.data.type === "RESOURCE" ? "Kaynak" : undefined;
        return true;
      });
      if (!found) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
    }
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Post update failed", error);
    return noStoreJson({ error: "Gönderi güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const postId = await parsePostId(params);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:posts:delete`, 12, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const post = await getPrisma().post.findFirst({
        where: { id: postId.data, universityId: viewer.university.id, status: "ACTIVE" },
        select: { authorId: true, storedObjectId: true },
      });
      if (!post) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
      const isModerator = viewer.systemRole !== "STUDENT";
      if (post.authorId !== viewer.id && !isModerator) {
        return noStoreJson({ error: "Bu gönderiyi kaldıramazsın." }, { status: 403 });
      }
      await getPrisma().$transaction(async (tx) => {
        await revokeStoredObject(tx, post.storedObjectId);
        await tx.post.update({
          where: { id: postId.data },
          data: { status: "REMOVED", imageUrl: null },
        });
        if (isModerator && post.authorId !== viewer.id) {
          await tx.moderationAction.create({
            data: {
              moderatorId: viewer.id,
              universityId: viewer.university.id,
              subjectType: "POST",
              subjectId: postId.data,
              action: "CONTENT_REMOVED",
              notes: "Moderatör tarafından doğrudan kaldırıldı.",
            },
          });
          await tx.notification.create({
            data: {
              userId: post.authorId,
              actorId: viewer.id,
              universityId: viewer.university.id,
              type: "MODERATION",
              title: "Gönderin kaldırıldı",
              body: "Gönderin topluluk kuralları kapsamında yayından kaldırıldı.",
              href: "/topluluk-kurallari",
            },
          });
        }
        await recordAdminAuditEvent(tx, {
          action: "POST_REMOVED",
          actorId: viewer.id,
          actorLabel: viewer.name,
          title: isModerator && post.authorId !== viewer.id ? "Paylaşımı moderasyonla kaldırdı" : "Paylaşımını kaldırdı",
          detail: "Paylaşım yayından kaldırıldı.",
          subjectType: "POST",
          subjectId: postId.data,
          subjectLabel: "Paylaşım",
          universityId: viewer.university.id,
        });
      });
    } else {
      const found = await updateDemoState((state) => {
        const before = state.posts.length;
        state.posts = state.posts.filter((item) => item.id !== postId.data);
        return state.posts.length !== before;
      });
      if (!found) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
    }
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Post delete failed", error);
    return noStoreJson({ error: "Gönderi kaldırılamadı." }, { status: 500 });
  }
}
