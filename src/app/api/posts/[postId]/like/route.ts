import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function changeLike(postIdValue: string, liked: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const postId = entityIdSchema.safeParse(postIdValue);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });

  const rateLimit = await checkRateLimit(`${viewer.id}:posts:like`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const post = await getPrisma().post.findFirst({
        where: {
          id: postId.data,
          status: "ACTIVE",
          ...visibleContentScopeWhere(viewer.university.id),
        },
        select: { id: true, authorId: true, scope: true },
      });
      if (!post) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
      if (post.authorId !== viewer.id) {
        const blocked = await getPrisma().userBlock.findFirst({
          where: {
            OR: [
              { blockerId: viewer.id, blockedId: post.authorId },
              { blockerId: post.authorId, blockedId: viewer.id },
            ],
          },
          select: { blockerId: true },
        });
        if (blocked) return noStoreJson({ error: "Bu gönderiyle etkileşim kuramazsın." }, { status: 403 });
      }
      await getPrisma().$transaction(async (tx) => {
        const existing = await tx.postLike.findUnique({
          where: { userId_postId: { userId: viewer.id, postId: postId.data } },
        });
        if (liked && !existing) {
          await tx.postLike.create({ data: { userId: viewer.id, postId: postId.data } });
          await tx.post.update({ where: { id: postId.data }, data: { likeCount: { increment: 1 } } });
          if (post.authorId !== viewer.id && post.scope === "LOCAL") {
            await tx.notification.upsert({
              where: { dedupeKey: `post-like:${postId.data}:${viewer.id}` },
              create: {
                userId: post.authorId,
                actorId: viewer.id,
                universityId: viewer.university.id,
                type: "POST_LIKE",
                title: "Yeni beğeni",
                body: `${viewer.name} gönderini beğendi.`,
                href: "/akis",
                dedupeKey: `post-like:${postId.data}:${viewer.id}`,
              },
              update: { readAt: null, createdAt: new Date() },
            });
          }
        } else if (!liked && existing) {
          await tx.postLike.delete({ where: { userId_postId: { userId: viewer.id, postId: postId.data } } });
          await tx.post.update({ where: { id: postId.data }, data: { likeCount: { decrement: 1 } } });
          await tx.notification.deleteMany({
            where: { dedupeKey: `post-like:${postId.data}:${viewer.id}` },
          });
        }
      });
    } else {
      const found = await updateDemoState((state) => {
        const post = state.posts.find((item) => item.id === postId.data);
        if (!post) return false;
        const ids = new Set(state.likedPostIds);
        const wasLiked = ids.has(postId.data);
        if (liked) ids.add(postId.data);
        else ids.delete(postId.data);
        if (liked !== wasLiked) post.likes = Math.max(0, post.likes + (liked ? 1 : -1));
        state.likedPostIds = [...ids];
        return true;
      });
      if (!found) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
    }
    return noStoreJson({ success: true, liked });
  } catch (error) {
    console.error("Post like mutation failed", error);
    return noStoreJson({ error: "Beğeni güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeLike((await params).postId, true);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeLike((await params).postId, false);
}
