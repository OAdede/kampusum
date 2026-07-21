import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function changeBookmark(resourceIdValue: string, saved: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const resourceId = entityIdSchema.safeParse(resourceIdValue);
  if (!resourceId.success) return noStoreJson({ error: resourceId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:resources:bookmark`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const resource = await getPrisma().resource.findFirst({
        where: {
          id: resourceId.data,
          status: "ACTIVE",
          ...visibleContentScopeWhere(viewer.university.id),
        },
        select: { id: true },
      });
      if (!resource) return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
      if (saved) {
        await getPrisma().bookmark.upsert({
          where: { userId_resourceId: { userId: viewer.id, resourceId: resourceId.data } },
          create: { userId: viewer.id, resourceId: resourceId.data },
          update: {},
        });
      } else {
        await getPrisma().bookmark.deleteMany({ where: { userId: viewer.id, resourceId: resourceId.data } });
      }
    } else {
      const found = await updateDemoState((state) => {
        if (!state.resources.some((item) => item.id === resourceId.data)) return false;
        const ids = new Set(state.resourceBookmarkIds);
        if (saved) ids.add(resourceId.data);
        else ids.delete(resourceId.data);
        state.resourceBookmarkIds = [...ids];
        return true;
      });
      if (!found) return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
    }
    return noStoreJson({ success: true, saved });
  } catch (error) {
    console.error("Resource bookmark mutation failed", error);
    return noStoreJson({ error: "Kaydetme durumu güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ resourceId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeBookmark((await params).resourceId, true);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ resourceId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeBookmark((await params).resourceId, false);
}
