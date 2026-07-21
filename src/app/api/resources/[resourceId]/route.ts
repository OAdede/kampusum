import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { revokeStoredObject } from "@/lib/stored-objects";
import { entityIdSchema, resourceUpdateSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function parseResourceId(params: Promise<{ resourceId: string }>) {
  return entityIdSchema.safeParse((await params).resourceId);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ resourceId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const resourceId = await parseResourceId(params);
  if (!resourceId.success) return noStoreJson({ error: resourceId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:resources:update`, 15, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, resourceUpdateSchema);
  if (!parsed.success) return parsed.response;

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const resource = await getPrisma().resource.findFirst({
        where: { id: resourceId.data, universityId: viewer.university.id, status: "ACTIVE" },
        select: { ownerId: true, fileUrl: true, url: true },
      });
      if (!resource) return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
      if (resource.ownerId !== viewer.id) return noStoreJson({ error: "Yalnızca kendi kaynağını düzenleyebilirsin." }, { status: 403 });
      const { rightsConfirmed, ...data } = parsed.data;
      if (!resource.fileUrl && !data.url && !resource.url) {
        return noStoreJson({ error: "Kaynak için dosya veya bağlantı gerekli." }, { status: 400 });
      }
      await getPrisma().$transaction(async (tx) => {
        await tx.resource.update({
          where: { id: resourceId.data },
          data: {
            ...data,
            courseCode: data.courseCode || null,
            description: data.description || null,
            url: data.url || resource.url,
            rightsConfirmedAt: rightsConfirmed ? new Date() : undefined,
          },
        });
        await recordAdminAuditEvent(tx, {
          action: "RESOURCE_UPDATED",
          actorId: viewer.id,
          actorLabel: viewer.name,
          title: "Kaynağını düzenledi",
          detail: parsed.data.category,
          subjectType: "RESOURCE",
          subjectId: resourceId.data,
          subjectLabel: parsed.data.title,
          universityId: viewer.university.id,
        });
      });
    } else {
      const found = await updateDemoState((state) => {
        const resource = state.resources.find((item) => item.id === resourceId.data);
        if (!resource) return false;
        resource.title = parsed.data.title;
        resource.description = parsed.data.description;
        resource.courseCode = parsed.data.courseCode || "GENEL";
        resource.tags = parsed.data.tags;
        resource.url = parsed.data.url || resource.url;
        return true;
      });
      if (!found) return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
    }
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Resource update failed", error);
    return noStoreJson({ error: "Kaynak güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ resourceId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const resourceId = await parseResourceId(params);
  if (!resourceId.success) return noStoreJson({ error: resourceId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:resources:delete`, 10, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const resource = await getPrisma().resource.findFirst({
        where: { id: resourceId.data, universityId: viewer.university.id, status: "ACTIVE" },
        select: { ownerId: true, storedObjectId: true, title: true },
      });
      if (!resource) return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
      const isModerator = viewer.systemRole !== "STUDENT";
      if (resource.ownerId !== viewer.id && !isModerator) return noStoreJson({ error: "Bu kaynağı kaldıramazsın." }, { status: 403 });

      await getPrisma().$transaction(async (tx) => {
        await revokeStoredObject(tx, resource.storedObjectId);
        await tx.resource.update({ where: { id: resourceId.data }, data: { status: "REMOVED", fileUrl: null } });
        if (isModerator && resource.ownerId !== viewer.id) {
          await tx.moderationAction.create({
            data: {
              moderatorId: viewer.id,
              universityId: viewer.university.id,
              subjectType: "RESOURCE",
              subjectId: resourceId.data,
              action: "CONTENT_REMOVED",
              notes: "Moderatör tarafından doğrudan kaldırıldı.",
            },
          });
        }
        await recordAdminAuditEvent(tx, {
          action: "RESOURCE_REMOVED",
          actorId: viewer.id,
          actorLabel: viewer.name,
          title: isModerator && resource.ownerId !== viewer.id ? "Kaynağı moderasyonla kaldırdı" : "Kaynağını kaldırdı",
          detail: resource.title,
          subjectType: "RESOURCE",
          subjectId: resourceId.data,
          subjectLabel: resource.title,
          universityId: viewer.university.id,
        });
      });
    } else {
      const found = await updateDemoState((state) => {
        const before = state.resources.length;
        state.resources = state.resources.filter((item) => item.id !== resourceId.data);
        return state.resources.length !== before;
      });
      if (!found) return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
    }
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Resource delete failed", error);
    return noStoreJson({ error: "Kaynak kaldırılamadı." }, { status: 500 });
  }
}
