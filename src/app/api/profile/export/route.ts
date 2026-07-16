import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { logServerEvent } from "@/lib/observability";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireCampusViewer } from "@/lib/viewer";

const PAGE_SIZE = 250;

export async function GET() {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Veri dışa aktarma canlı hesaplarda kullanılabilir." }, { status: 503 });
  }
  const rateLimit = await checkRateLimit(`${viewer.id}:profile:export`, 5, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: viewer.id },
    select: {
      id: true,
      name: true,
      email: true,
      academicEmail: true,
      academicEmailVerifiedAt: true,
      academicEmailVerification: { select: { email: true, expiresAt: true, createdAt: true } },
      image: true,
      headline: true,
      faculty: true,
      department: true,
      graduationYear: true,
      bio: true,
      portfolioUrl: true,
      skills: true,
      campusRole: true,
      campusMembershipStatus: true,
      onboardingCompletedAt: true,
      termsAcceptedAt: true,
      privacyAcceptedAt: true,
      createdAt: true,
      updatedAt: true,
      university: { select: { name: true, location: true } },
    },
  });
  if (!user) return noStoreJson({ error: "Hesap bulunamadı." }, { status: 404 });

  const encoder = new TextEncoder();
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (value: string) => controller.enqueue(encoder.encode(value));
      const writeArray = async <T>(
        name: string,
        loadPage: (skip: number) => Promise<T[]>,
      ) => {
        write(`,${JSON.stringify(name)}:[`);
        let first = true;
        for (let skip = 0; !cancelled; skip += PAGE_SIZE) {
          const rows = await loadPage(skip);
          for (const row of rows) {
            write(`${first ? "" : ","}${JSON.stringify(row)}`);
            first = false;
          }
          if (rows.length < PAGE_SIZE) break;
        }
        write("]");
      };

      try {
        write(`{"exportedAt":${JSON.stringify(new Date().toISOString())},"user":${JSON.stringify(user)}`);
        await writeArray("posts", (skip) => prisma.post.findMany({
          where: { authorId: viewer.id },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { id: true, type: true, content: true, imageUrl: true, tags: true, status: true, createdAt: true, updatedAt: true },
        }));
        await writeArray("replies", (skip) => prisma.postReply.findMany({
          where: { authorId: viewer.id },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { id: true, postId: true, content: true, status: true, createdAt: true, updatedAt: true },
        }));
        await writeArray("resources", (skip) => prisma.resource.findMany({
          where: { ownerId: viewer.id },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { id: true, title: true, description: true, category: true, courseCode: true, url: true, fileUrl: true, fileName: true, tags: true, status: true, createdAt: true, updatedAt: true },
        }));
        await writeArray("eventRsvps", (skip) => prisma.eventRsvp.findMany({
          where: { userId: viewer.id },
          orderBy: [{ createdAt: "asc" }, { eventId: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { eventId: true, createdAt: true },
        }));
        await writeArray("memberships", (skip) => prisma.communityMember.findMany({
          where: { userId: viewer.id },
          orderBy: [{ joinedAt: "asc" }, { communityId: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { communityId: true, role: true, joinedAt: true },
        }));
        await writeArray("schedule", (skip) => prisma.scheduleItem.findMany({
          where: { userId: viewer.id },
          orderBy: [{ startsAt: "asc" }, { id: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { id: true, title: true, code: true, location: true, startsAt: true, endsAt: true, kind: true, createdAt: true, updatedAt: true },
        }));
        await writeArray("connections", (skip) => prisma.connection.findMany({
          where: { OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }] },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { id: true, requesterId: true, recipientId: true, status: true, respondedAt: true, createdAt: true, updatedAt: true },
        }));
        await writeArray("directMessages", (skip) => prisma.directMessage.findMany({
          where: { conversation: { connection: { OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }] } } },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          skip,
          take: PAGE_SIZE,
          select: { id: true, conversationId: true, senderId: true, body: true, status: true, readAt: true, deletedAt: true, createdAt: true, updatedAt: true },
        }));
        if (!cancelled) {
          write("}");
          controller.close();
        }
      } catch (error) {
        logServerEvent("error", "profile_export.streaming_failed", { userId: viewer.id }, error);
        controller.error(error);
      }
    },
    cancel() {
      cancelled = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="kampusum-verilerim-${new Date().toISOString().slice(0, 10)}.json"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
