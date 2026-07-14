import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { updateDemoState } from "@/lib/demo-store";
import { campusEvents } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function changeRsvp(eventIdValue: string, attending: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const eventId = entityIdSchema.safeParse(eventIdValue);
  if (!eventId.success) return noStoreJson({ error: eventId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:events:rsvp`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const event = await getPrisma().event.findFirst({
        where: {
          id: eventId.data,
          status: "ACTIVE",
          publicationStatus: "PUBLISHED",
          cancelledAt: null,
          ...visibleContentScopeWhere(viewer.university.id),
        },
        select: { id: true, startsAt: true, capacity: true, _count: { select: { attendees: true } } },
      });
      if (!event) return noStoreJson({ error: "Etkinlik bulunamadı." }, { status: 404 });
      const existing = await getPrisma().eventRsvp.findUnique({
        where: { userId_eventId: { userId: viewer.id, eventId: eventId.data } },
      });
      if (attending && !existing) {
        if (event.startsAt <= new Date()) {
          return noStoreJson({ error: "Başlamış bir etkinliğe yeni katılım eklenemez." }, { status: 409 });
        }
        if (event.capacity && event._count.attendees >= event.capacity) {
          return noStoreJson({ error: "Etkinlik kontenjanı dolu." }, { status: 409 });
        }
        await getPrisma().eventRsvp.create({ data: { userId: viewer.id, eventId: eventId.data } });
      } else if (!attending && existing) {
        await getPrisma().eventRsvp.delete({
          where: { userId_eventId: { userId: viewer.id, eventId: eventId.data } },
        });
      }
    } else {
      if (!campusEvents.some((item) => item.id === eventId.data)) {
        return noStoreJson({ error: "Etkinlik bulunamadı." }, { status: 404 });
      }
      await updateDemoState((state) => {
        const ids = new Set(state.eventRsvpIds);
        if (attending) ids.add(eventId.data);
        else ids.delete(eventId.data);
        state.eventRsvpIds = [...ids];
      });
    }
    return noStoreJson({ success: true, attending });
  } catch (error) {
    console.error("Event RSVP mutation failed", error);
    return noStoreJson({ error: "Katılım durumu güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  return changeRsvp((await params).eventId, true);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  return changeRsvp((await params).eventId, false);
}
