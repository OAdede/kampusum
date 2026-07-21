import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function changeBookmark(postIdValue: string, saved: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const postId = entityIdSchema.safeParse(postIdValue);
  if (!postId.success) return noStoreJson({ error: postId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:posts:bookmark`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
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
      if (saved) {
        await getPrisma().postBookmark.upsert({
          where: { userId_postId: { userId: viewer.id, postId: postId.data } },
          create: { userId: viewer.id, postId: postId.data },
          update: {},
        });
      } else {
        await getPrisma().postBookmark.deleteMany({ where: { userId: viewer.id, postId: postId.data } });
      }
    } else {
      const found = await updateDemoState((state) => {
        if (!state.posts.some((item) => item.id === postId.data)) return false;
        const ids = new Set(state.savedPostIds);
        if (saved) ids.add(postId.data);
        else ids.delete(postId.data);
        state.savedPostIds = [...ids];
        return true;
      });
      if (!found) return noStoreJson({ error: "Gönderi bulunamadı." }, { status: 404 });
    }
    return noStoreJson({ success: true, saved });
  } catch (error) {
    console.error("Post bookmark mutation failed", error);
    return noStoreJson({ error: "Kaydetme durumu güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeBookmark((await params).postId, true);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeBookmark((await params).postId, false);
}
