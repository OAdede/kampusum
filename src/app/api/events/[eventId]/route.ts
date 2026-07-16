import { revalidatePath } from "next/cache";
import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, eventInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function parseEventId(params: Promise<{ eventId: string }>) {
  return entityIdSchema.safeParse((await params).eventId);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const eventId = await parseEventId(params);
  if (!eventId.success) return noStoreJson({ error: eventId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:events:update`, 12, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, eventInputSchema);
  if (!parsed.success) return parsed.response;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ success: true, demo: true });

  try {
    const event = await getPrisma().event.findFirst({
      where: { id: eventId.data, universityId: viewer.university.id, status: "ACTIVE" },
      select: {
        createdById: true,
        cancelledAt: true,
        attendees: { select: { userId: true } },
      },
    });
    if (!event) return noStoreJson({ error: "Etkinlik bulunamadı." }, { status: 404 });
    if (event.createdById !== viewer.id) return noStoreJson({ error: "Yalnızca oluşturduğun etkinliği düzenleyebilirsin." }, { status: 403 });
    if (event.cancelledAt) return noStoreJson({ error: "İptal edilmiş etkinlik düzenlenemez." }, { status: 409 });

    const changedAt = Date.now();
    await getPrisma().$transaction(async (tx) => {
      await tx.event.update({
        where: { id: eventId.data },
        data: {
          title: parsed.data.title,
          description: parsed.data.description,
          organizer: parsed.data.organizer,
          category: parsed.data.category,
          location: parsed.data.location,
          startsAt: new Date(parsed.data.startsAt),
          endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
          capacity: parsed.data.capacity || null,
          coverColor: parsed.data.coverColor,
          tags: parsed.data.tags,
        },
      });
      const recipients = event.attendees.filter((attendee) => attendee.userId !== viewer.id);
      if (recipients.length) {
        await tx.notification.createMany({
          data: recipients.map((attendee) => ({
            userId: attendee.userId,
            actorId: viewer.id,
            universityId: viewer.university.id,
            type: "EVENT_UPDATED" as const,
            title: "Etkinlik güncellendi",
            body: `${parsed.data.title} etkinliğinin tarih veya konum bilgileri değişti.`,
            href: "/etkinlikler",
            dedupeKey: `event-update:${eventId.data}:${attendee.userId}:${changedAt}`,
          })),
          skipDuplicates: true,
        });
      }
    });
    revalidatePath("/dashboard");
    revalidatePath("/etkinlikler");
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Event update failed", error);
    return noStoreJson({ error: "Etkinlik güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const eventId = await parseEventId(params);
  if (!eventId.success) return noStoreJson({ error: eventId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:events:cancel`, 8, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ success: true, demo: true, cancelled: true });

  try {
    const event = await getPrisma().event.findFirst({
      where: { id: eventId.data, universityId: viewer.university.id, status: "ACTIVE" },
      select: {
        title: true,
        createdById: true,
        cancelledAt: true,
        attendees: { select: { userId: true } },
      },
    });
    if (!event) return noStoreJson({ error: "Etkinlik bulunamadı." }, { status: 404 });
    const isModerator = viewer.systemRole !== "STUDENT";
    if (event.createdById !== viewer.id && !isModerator) return noStoreJson({ error: "Bu etkinliği iptal edemezsin." }, { status: 403 });
    if (event.cancelledAt) return noStoreJson({ error: "Etkinlik zaten iptal edilmiş." }, { status: 409 });

    const cancelledAt = new Date();
    await getPrisma().$transaction(async (tx) => {
      const moderatorRemoval = isModerator && event.createdById !== viewer.id;
      await tx.event.update({
        where: { id: eventId.data },
        data: moderatorRemoval ? { status: "REMOVED" } : { cancelledAt },
      });
      if (event.attendees.length) {
        await tx.notification.createMany({
          data: event.attendees.map((attendee) => ({
            userId: attendee.userId,
            actorId: viewer.id,
            universityId: viewer.university.id,
            type: "EVENT_CANCELLED" as const,
            title: "Etkinlik iptal edildi",
            body: `${event.title} etkinliği iptal edildi.`,
            href: "/etkinlikler",
            dedupeKey: `event-cancel:${eventId.data}:${attendee.userId}`,
          })),
          skipDuplicates: true,
        });
      }
      if (moderatorRemoval) {
        await tx.moderationAction.create({
          data: {
            moderatorId: viewer.id,
            universityId: viewer.university.id,
            subjectType: "EVENT",
            subjectId: eventId.data,
            action: "CONTENT_REMOVED",
            notes: "Moderatör tarafından doğrudan kaldırıldı.",
          },
        });
      }
    });
    revalidatePath("/dashboard");
    revalidatePath("/etkinlikler");
    return noStoreJson({ success: true, cancelled: event.createdById === viewer.id });
  } catch (error) {
    console.error("Event cancel failed", error);
    return noStoreJson({ error: "Etkinlik iptal edilemedi." }, { status: 500 });
  }
}
