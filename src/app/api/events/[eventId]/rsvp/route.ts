import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { visibleContentScopeWhere } from "@/lib/content-scope";
import { updateDemoState } from "@/lib/demo-store";
import { campusEvents } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

class RsvpError extends Error {
  constructor(message: string, readonly status: 404 | 409) {
    super(message);
    this.name = "RsvpError";
  }
}

function isSerializableConflict(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "P2034");
}

async function changeRsvp(eventIdValue: string, attending: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const eventId = entityIdSchema.safeParse(eventIdValue);
  if (!eventId.success) return noStoreJson({ error: eventId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:events:rsvp`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const prisma = getPrisma();
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          await prisma.$transaction(async (tx) => {
            const event = await tx.event.findFirst({
              where: {
                id: eventId.data,
                status: "ACTIVE",
                publicationStatus: "PUBLISHED",
                cancelledAt: null,
                ...visibleContentScopeWhere(viewer.university.id),
              },
              select: {
                id: true,
                startsAt: true,
                capacity: true,
                _count: { select: { attendees: true } },
              },
            });
            if (!event) throw new RsvpError("Etkinlik bulunamadı.", 404);
            const existing = await tx.eventRsvp.findUnique({
              where: { userId_eventId: { userId: viewer.id, eventId: eventId.data } },
            });
            if (attending && !existing) {
              if (event.startsAt <= new Date()) {
                throw new RsvpError("Başlamış bir etkinliğe yeni katılım eklenemez.", 409);
              }
              if (event.capacity && event._count.attendees >= event.capacity) {
                throw new RsvpError("Etkinlik kontenjanı dolu.", 409);
              }
              await tx.eventRsvp.create({ data: { userId: viewer.id, eventId: eventId.data } });
            } else if (!attending && existing) {
              await tx.eventRsvp.delete({
                where: { userId_eventId: { userId: viewer.id, eventId: eventId.data } },
              });
            }
          }, { isolationLevel: "Serializable" });
          break;
        } catch (error) {
          if (isSerializableConflict(error) && attempt < 2) continue;
          throw error;
        }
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
    if (error instanceof RsvpError) {
      return noStoreJson({ error: error.message }, { status: error.status });
    }
    console.error("Event RSVP mutation failed", error);
    return noStoreJson({ error: "Katılım durumu güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeRsvp((await params).eventId, true);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeRsvp((await params).eventId, false);
}
