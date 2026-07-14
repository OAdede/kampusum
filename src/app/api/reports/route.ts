import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { reportInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (viewer.id === "demo-student") {
    return noStoreJson({ success: true, demo: true }, { status: 201 });
  }
  if (!hasDatabaseConfig()) {
    return noStoreJson({ error: "Bildirim canlı hesaplarda kullanılabilir." }, { status: 503 });
  }
  const rateLimit = await checkRateLimit(`${viewer.id}:reports:create`, 12, 24 * 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, reportInputSchema);
  if (!parsed.success) return parsed.response;

  const prisma = getPrisma();
  const where = { id: parsed.data.subjectId, universityId: viewer.university.id, status: "ACTIVE" as const };
  let exists: { id: string } | null = null;
  if (parsed.data.subjectType === "POST") {
    exists = await prisma.post.findFirst({ where, select: { id: true } });
  } else if (parsed.data.subjectType === "REPLY") {
    exists = await prisma.postReply.findFirst({
      where: {
        id: parsed.data.subjectId,
        status: "ACTIVE",
        post: { universityId: viewer.university.id, status: "ACTIVE" },
      },
      select: { id: true },
    });
  } else if (parsed.data.subjectType === "RESOURCE") {
    exists = await prisma.resource.findFirst({ where, select: { id: true } });
  } else if (parsed.data.subjectType === "EVENT") {
    exists = await prisma.event.findFirst({ where, select: { id: true } });
  } else if (parsed.data.subjectType === "COMMUNITY") {
    exists = await prisma.community.findFirst({ where, select: { id: true } });
  } else if (parsed.data.subjectType === "MESSAGE") {
    exists = await prisma.directMessage.findFirst({
      where: {
        id: parsed.data.subjectId,
        senderId: { not: viewer.id },
        status: "ACTIVE",
        conversation: {
          universityId: viewer.university.id,
          connection: {
            status: "ACCEPTED",
            OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }],
          },
        },
      },
      select: { id: true },
    });
  } else {
    if (parsed.data.subjectId === viewer.id) {
      return noStoreJson({ error: "Kendi profilini bildiremezsin." }, { status: 400 });
    }
    exists = await prisma.user.findFirst({
      where: {
        id: parsed.data.subjectId,
        universityId: viewer.university.id,
        accountStatus: "ACTIVE",
        onboardingCompletedAt: { not: null },
      },
      select: { id: true },
    });
  }
  if (!exists) return noStoreJson({ error: parsed.data.subjectType === "USER" ? "Bildirilecek profil bulunamadı." : "Bildirilecek içerik bulunamadı." }, { status: 404 });

  const existingReport = await prisma.contentReport.findFirst({
    where: {
      reporterId: viewer.id,
      universityId: viewer.university.id,
      subjectType: parsed.data.subjectType,
      subjectId: parsed.data.subjectId,
      status: { in: ["OPEN", "REVIEWED"] },
    },
    select: { id: true },
  });
  if (existingReport) return noStoreJson({ error: "Bu içerik için bildirimin zaten inceleniyor." }, { status: 409 });

  try {
    await prisma.contentReport.create({
      data: {
        reporterId: viewer.id,
        universityId: viewer.university.id,
        subjectType: parsed.data.subjectType,
        subjectId: parsed.data.subjectId,
        reason: parsed.data.reason,
        details: parsed.data.details || null,
      },
    });
    return noStoreJson({ success: true }, { status: 201 });
  } catch (error) {
    const isDuplicate = error instanceof Error && error.message.includes("Unique constraint");
    if (isDuplicate) return noStoreJson({ error: "Bu içeriği daha önce bildirdin." }, { status: 409 });
    console.error("Content report failed", error);
    return noStoreJson({ error: "Bildirim gönderilemedi." }, { status: 500 });
  }
}
