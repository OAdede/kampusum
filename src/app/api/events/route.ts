import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { eventInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Etkinlik oluşturmak için canlı veritabanı gerekli." }, { status: 503 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:events:create`, 6, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, eventInputSchema);
  if (!parsed.success) return parsed.response;

  const startsAt = new Date(parsed.data.startsAt);
  if (startsAt.getTime() < Date.now() - 5 * 60_000) {
    return noStoreJson({ error: "Etkinlik başlangıcı geçmişte olamaz." }, { status: 400 });
  }

  try {
    const event = await getPrisma().$transaction(async (tx) => {
      const created = await tx.event.create({
        data: {
          universityId: viewer.university.id,
          createdById: viewer.id,
          title: parsed.data.title,
          description: parsed.data.description,
          organizer: parsed.data.organizer,
          category: parsed.data.category,
          location: parsed.data.location,
          startsAt,
          endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
          capacity: parsed.data.capacity || null,
          coverColor: parsed.data.coverColor,
          tags: parsed.data.tags,
        },
        select: { id: true, title: true, startsAt: true, createdAt: true },
      });
      await recordAdminAuditEvent(tx, {
        action: "EVENT_CREATED",
        actorId: viewer.id,
        actorLabel: viewer.name,
        title: "Yeni etkinlik yayınladı",
        detail: created.title,
        subjectType: "EVENT",
        subjectId: created.id,
        subjectLabel: created.title,
        universityId: viewer.university.id,
        occurredAt: created.createdAt,
      });
      return created;
    });
    return noStoreJson({ success: true, data: event }, { status: 201 });
  } catch (error) {
    console.error("Event creation failed", error);
    return noStoreJson({ error: "Etkinlik oluşturulamadı. Yeniden dene." }, { status: 500 });
  }
}
