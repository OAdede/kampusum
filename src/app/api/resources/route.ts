import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { getResourcesPageData } from "@/lib/campus-data";
import { updateDemoState } from "@/lib/demo-store";
import { hasDatabaseConfig, getPrisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { claimStoredObject, StoredObjectAccessError } from "@/lib/stored-objects";
import { entityIdSchema, resourceInputSchema } from "@/lib/validators";
import { requireCampusExperienceViewer, requireCampusViewer } from "@/lib/viewer";

export async function GET(request: Request) {
  const viewer = await requireCampusExperienceViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const rateLimit = await checkRateLimit(`${viewer.id}:resources:read`, 120, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const cursorValue = new URL(request.url).searchParams.get("cursor");
  const cursor = cursorValue ? entityIdSchema.safeParse(cursorValue) : null;
  if (cursor && !cursor.success) return noStoreJson({ error: "Kaynak imleci geçersiz." }, { status: 400 });
  try {
    return noStoreJson({ success: true, data: await getResourcesPageData({ cursor: cursor?.data, limit: 24 }) });
  } catch (error) {
    console.error("Resource pagination failed", error);
    return noStoreJson({ error: "Kaynakların devamı yüklenemedi." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) {
    return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:resources:create`, 12, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const result = await parseJsonBody(request, resourceInputSchema);
  if (!result.success) return result.response;

  if (hasDatabaseConfig() && viewer.id !== "demo-student") {
    try {
      const { rightsConfirmed, storedObjectId, fileUrl } = result.data;
      if (!rightsConfirmed) {
        return noStoreJson({ error: "Paylaşım hakkı onayı gerekli." }, { status: 400 });
      }
      if (fileUrl && !storedObjectId) throw new StoredObjectAccessError();
      const resource = await getPrisma().$transaction(async (tx) => {
        const storedObject = storedObjectId
          ? await claimStoredObject(tx, {
              id: storedObjectId,
              ownerId: viewer.id,
              universityId: viewer.university.id,
              purpose: "RESOURCE",
            })
          : null;
        const resource = await tx.resource.create({
          data: {
            ownerId: viewer.id,
            universityId: viewer.university.id,
            rightsConfirmedAt: new Date(),
            title: result.data.title,
            description: result.data.description,
            courseCode: result.data.courseCode,
            category: result.data.category,
            url: result.data.url,
            tags: result.data.tags,
            fileUrl: storedObject?.fileUrl,
            storedObjectId: storedObject?.id,
            fileName: storedObject?.fileName,
            fileSize: storedObject?.fileSize,
            mimeType: storedObject?.mimeType,
          },
          select: {
            id: true,
            title: true,
            description: true,
            courseCode: true,
            category: true,
            fileName: true,
            fileSize: true,
            url: true,
            fileUrl: true,
            createdAt: true,
          },
        });
        await recordAdminAuditEvent(tx, {
          action: "RESOURCE_CREATED",
          actorId: viewer.id,
          actorLabel: viewer.name,
          title: "Yeni kaynak paylaştı",
          detail: `${result.data.category} · Yerel`,
          subjectType: "RESOURCE",
          subjectId: resource.id,
          subjectLabel: resource.title,
          universityId: viewer.university.id,
          occurredAt: resource.createdAt,
        });
        return resource;
      });

      return noStoreJson({ success: true, data: resource }, { status: 201 });
    } catch (error) {
      if (error instanceof StoredObjectAccessError) {
        return noStoreJson({ error: error.message }, { status: 400 });
      }
      console.error("Resource creation failed", error);
      return noStoreJson(
        { error: "Kaynak kaydedilemedi. Lütfen yeniden deneyin." },
        { status: 500 },
      );
    }
  }

  const id = `demo-${crypto.randomUUID()}`;
  const categoryLabels = {
    NOTE: "Ders notu",
    SLIDE: "Sunum",
    EXAM: "Çıkmış soru",
    LINK: "Bağlantı",
    BOOK: "Bağlantı",
    OTHER: "Bağlantı",
  } as const;
  await updateDemoState((state) => {
    state.resources.unshift({
      id,
      title: result.data.title,
      description: result.data.description,
      courseCode: result.data.courseCode,
      category: categoryLabels[result.data.category],
      author: viewer.name,
      time: "Şimdi",
      fileType: result.data.fileName
        ? `${result.data.fileName.split(".").pop()?.toLocaleUpperCase("tr-TR") || "DOSYA"}`
        : "Bağlantı",
      downloads: 0,
      tags: result.data.tags,
      url: result.data.fileUrl || result.data.url || undefined,
    });
  });

  return noStoreJson(
    { success: true, demo: true, data: { id, ...result.data, createdAt: new Date().toISOString() } },
    { status: 201 },
  );
}
