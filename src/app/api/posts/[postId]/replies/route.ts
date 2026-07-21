import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { getDemoState, updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, replyInputSchema } from "@/lib/validators";
import { requireCampusExperienceViewer, requireCampusViewer } from "@/lib/viewer";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const viewer = await requireCampusExperienceViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const postId = entityIdSchema.safeParse((await params).postId);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });

  if (hasDatabaseConfig() && viewer.id !== "demo-student") {
    const post = await getPrisma().post.findFirst({
      where: {
        id: postId.data,
        status: "ACTIVE",
        ...visibleContentScopeWhere(viewer.university.id),
      },
      select: { id: true },
    });
    if (!post) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
    const blocks = await getPrisma().userBlock.findMany({
      where: { OR: [{ blockerId: viewer.id }, { blockedId: viewer.id }] },
      select: { blockerId: true, blockedId: true },
    });
    const hiddenUserIds = blocks.map((block) => block.blockerId === viewer.id ? block.blockedId : block.blockerId);
    const replies = await getPrisma().postReply.findMany({
      where: {
        postId: post.id,
        status: "ACTIVE",
        ...(hiddenUserIds.length ? { authorId: { notIn: hiddenUserIds } } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: {
        id: true,
        authorId: true,
        content: true,
        createdAt: true,
        author: { select: { name: true, department: true, image: true } },
      },
    });
    return noStoreJson({
      success: true,
      data: replies.map((reply) => ({
        id: reply.id,
        authorId: reply.authorId,
        content: reply.content,
        author: reply.author.name || "Kampüsüm kullanıcısı",
        department: reply.author.department || "Kampüs üyesi",
        image: reply.author.image,
        createdAt: reply.createdAt.toISOString(),
        canManage: reply.authorId === viewer.id || viewer.systemRole !== "STUDENT",
      })),
    });
  }

  const state = await getDemoState();
  const replies = state.repliesByPost[postId.data] || [];
  return noStoreJson({
    success: true,
    demo: true,
    data: replies.map((content, index) => ({
      id: `demo-${index}`,
      content,
      author: state.profile.name,
      department: state.profile.department,
      image: state.profile.image,
      createdAt: new Date().toISOString(),
      canManage: true,
    })),
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const postId = entityIdSchema.safeParse((await params).postId);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:posts:reply`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, replyInputSchema);
  if (!parsed.success) return parsed.response;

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
        if (blocked) return noStoreJson({ error: "Bu gönderiye yanıt veremezsin." }, { status: 403 });
      }
      const reply = await getPrisma().$transaction(async (tx) => {
        const created = await tx.postReply.create({
          data: { postId: postId.data, authorId: viewer.id, content: parsed.data.content },
          select: { id: true, createdAt: true },
        });
        await tx.post.update({ where: { id: postId.data }, data: { replyCount: { increment: 1 } } });
        if (post.authorId !== viewer.id && post.scope === "LOCAL") {
          await tx.notification.create({
            data: {
              userId: post.authorId,
              actorId: viewer.id,
              universityId: viewer.university.id,
              type: "POST_REPLY",
              title: "Gönderine yanıt geldi",
              body: `${viewer.name}: ${parsed.data.content.slice(0, 120)}`,
              href: "/akis",
              dedupeKey: `post-reply:${created.id}`,
            },
          });
        }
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
