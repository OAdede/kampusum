import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireApiViewer } from "@/lib/viewer";

async function changeLike(postIdValue: string, liked: boolean) {
  const viewer = await requireApiViewer();
  if (!viewer) return noStoreJson({ error: "Oturum gerekli." }, { status: 401 });
  const postId = entityIdSchema.safeParse(postIdValue);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });

  const rateLimit = checkRateLimit(`${viewer.id}:posts:like`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const post = await getPrisma().post.findUnique({ where: { id: postId.data }, select: { id: true } });
      if (!post) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
      await getPrisma().$transaction(async (tx) => {
        const existing = await tx.postLike.findUnique({
          where: { userId_postId: { userId: viewer.id, postId: postId.data } },
        });
        if (liked && !existing) {
          await tx.postLike.create({ data: { userId: viewer.id, postId: postId.data } });
          await tx.post.update({ where: { id: postId.data }, data: { likeCount: { increment: 1 } } });
        } else if (!liked && existing) {
          await tx.postLike.delete({ where: { userId_postId: { userId: viewer.id, postId: postId.data } } });
          await tx.post.update({ where: { id: postId.data }, data: { likeCount: { decrement: 1 } } });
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

export async function PUT(_request: Request, { params }: { params: Promise<{ postId: string }> }) {
  return changeLike((await params).postId, true);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ postId: string }> }) {
  return changeLike((await params).postId, false);
}
