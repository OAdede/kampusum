import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, replyInputSchema } from "@/lib/validators";
import { requireApiViewer } from "@/lib/viewer";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const viewer = await requireApiViewer();
  if (!viewer) return noStoreJson({ error: "Oturum gerekli." }, { status: 401 });
  const postId = entityIdSchema.safeParse((await params).postId);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = checkRateLimit(`${viewer.id}:posts:reply`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, replyInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const post = await getPrisma().post.findUnique({ where: { id: postId.data }, select: { id: true } });
      if (!post) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
      const reply = await getPrisma().$transaction(async (tx) => {
        const created = await tx.postReply.create({
          data: { postId: postId.data, authorId: viewer.id, content: parsed.data.content },
          select: { id: true, createdAt: true },
        });
        await tx.post.update({ where: { id: postId.data }, data: { replyCount: { increment: 1 } } });
        return created;
      });
      return noStoreJson({ success: true, data: reply }, { status: 201 });
    }

    const replyId = `demo-${crypto.randomUUID()}`;
    const found = await updateDemoState((state) => {
      const post = state.posts.find((item) => item.id === postId.data);
      if (!post) return false;
      state.repliesByPost[postId.data] = [
        ...(state.repliesByPost[postId.data] || []),
        parsed.data.content,
      ];
      post.replies += 1;
      return true;
    });
    if (!found) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
    return noStoreJson({ success: true, demo: true, data: { id: replyId } }, { status: 201 });
  } catch (error) {
    console.error("Post reply creation failed", error);
    return noStoreJson({ error: "Yanıt eklenemedi." }, { status: 500 });
  }
}
