import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireCampusViewer } from "@/lib/viewer";

export async function GET() {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Veri dışa aktarma canlı hesaplarda kullanılabilir." }, { status: 503 });
  }
  const rateLimit = await checkRateLimit(`${viewer.id}:profile:export`, 5, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const prisma = getPrisma();
  const [user, connections, directMessages] = await Promise.all([prisma.user.findUnique({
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
      posts: { select: { id: true, type: true, content: true, imageUrl: true, tags: true, createdAt: true, updatedAt: true } },
      replies: { select: { id: true, postId: true, content: true, createdAt: true, updatedAt: true } },
      resources: { select: { id: true, title: true, description: true, category: true, courseCode: true, url: true, fileUrl: true, fileName: true, tags: true, createdAt: true, updatedAt: true } },
      eventRsvps: { select: { eventId: true, createdAt: true } },
      memberships: { select: { communityId: true, role: true, joinedAt: true } },
      schedule: { select: { id: true, title: true, code: true, location: true, startsAt: true, endsAt: true, kind: true, createdAt: true, updatedAt: true } },
    },
  }), prisma.connection.findMany({
    where: { OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }] },
    orderBy: { createdAt: "asc" },
    select: { id: true, requesterId: true, recipientId: true, status: true, respondedAt: true, createdAt: true, updatedAt: true },
  }), prisma.directMessage.findMany({
    where: { conversation: { connection: { OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }] } } },
    orderBy: { createdAt: "asc" },
    select: { id: true, conversationId: true, senderId: true, body: true, status: true, readAt: true, deletedAt: true, createdAt: true, updatedAt: true },
  })]);
  if (!user) return noStoreJson({ error: "Hesap bulunamadı." }, { status: 404 });

  return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), user, connections, directMessages }, null, 2), {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="kampusum-verilerim-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
