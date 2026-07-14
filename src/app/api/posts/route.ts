import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import type { FeedPost } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { postInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });

  const rateLimit = await checkRateLimit(`${viewer.id}:posts:create`, 10, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const parsed = await parseJsonBody(request, postInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const created = await getPrisma().post.create({
        data: { authorId: viewer.id, universityId: viewer.university.id, ...parsed.data },
        select: { id: true, createdAt: true },
      });
      return noStoreJson({ success: true, data: created }, { status: 201 });
    }

    const kind = parsed.data.type === "QUESTION"
      ? "Soru"
      : parsed.data.type === "RESOURCE"
        ? "Kaynak"
        : undefined;
    const post: FeedPost = {
      id: `demo-${crypto.randomUUID()}`,
      authorId: viewer.id,
      author: viewer.name,
      initials: viewer.initials,
      role: `${viewer.department} · ${viewer.year}`,
      time: "Şimdi",
      content: parsed.data.content,
      tags: parsed.data.tags,
      likes: 0,
      replies: 0,
      tone: parsed.data.type === "QUESTION" ? "saffron" : parsed.data.type === "RESOURCE" ? "mint" : "blue",
      kind,
      imageUrl: parsed.data.imageUrl,
      canManage: true,
      membershipStatus: viewer.campusMembershipStatus,
    };
    await updateDemoState((state) => state.posts.unshift(post));
    return noStoreJson({ success: true, demo: true, data: post }, { status: 201 });
  } catch (error) {
    console.error("Post creation failed", error);
    return noStoreJson({ error: "Paylaşım kaydedilemedi. Yeniden deneyin." }, { status: 500 });
  }
}
