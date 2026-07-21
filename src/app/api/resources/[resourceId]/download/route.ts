import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ resourceId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const resourceId = entityIdSchema.safeParse((await params).resourceId);
  if (!resourceId.success) return noStoreJson({ error: resourceId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:resources:download`, 90, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const existing = await getPrisma().resource.findFirst({
        where: {
          id: resourceId.data,
          status: "ACTIVE",
          AND: [
            visibleContentScopeWhere(viewer.university.id),
            {
              OR: [
                { storedObject: { status: "ACTIVE" } },
                { storedObjectId: null, url: { not: null } },
              ],
            },
          ],
        },
        select: { id: true },
      });
      if (!existing) return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
      const resource = await getPrisma().resource.update({
        where: { id: existing.id },
        data: { downloadCount: { increment: 1 } },
        select: { fileUrl: true, url: true },
      });
      return noStoreJson({ success: true, data: { url: resource.fileUrl || resource.url } });
    }

    const url = await updateDemoState((state) => {
      const resource = state.resources.find((item) => item.id === resourceId.data);
      if (!resource) return undefined;
      resource.downloads += 1;
      return resource.url;
    });
    return noStoreJson({ success: true, demo: true, data: { url: url || null } });
  } catch (error) {
    console.error("Resource download registration failed", error);
    return noStoreJson({ error: "Kaynak açılamadı." }, { status: 500 });
  }
}
