import "server-only";

import { createHash, createHmac } from "node:crypto";

import type { Prisma, ReportSubjectType } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import type { ReportInput } from "@/lib/validators";
import type { CampusViewer } from "@/lib/viewer";

type EvidencePayload = {
  authorId: string | null;
  subjectRelations: {
    postId?: string;
    replyId?: string;
    resourceId?: string;
    eventId?: string;
    communityId?: string;
    messageId?: string;
    reportedUserId?: string;
  };
  snapshot: Prisma.InputJsonObject;
  context: Prisma.InputJsonObject;
};

export class ReportSubjectError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 404 | 409,
  ) {
    super(message);
    this.name = "ReportSubjectError";
  }
}

function evidenceHash(snapshot: Prisma.InputJsonObject, context: Prisma.InputJsonObject): string {
  return createHash("sha256").update(JSON.stringify({ snapshot, context })).digest("hex");
}

function evidenceSignature(input: {
  subjectType: ReportSubjectType;
  subjectId: string;
  contentHash: string;
  capturedAt: Date;
}): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is required for evidence integrity.");
  return createHmac("sha256", secret)
    .update(`v1:${input.subjectType}:${input.subjectId}:${input.contentHash}:${input.capturedAt.toISOString()}`)
    .digest("hex");
}

export async function cleanupExpiredReportEvidence(limit = 250): Promise<number> {
  const prisma = getPrisma();
  const expired = await prisma.reportEvidence.findMany({
    where: { retentionUntil: { lte: new Date() } },
    orderBy: { retentionUntil: "asc" },
    take: Math.min(Math.max(limit, 1), 1000),
    select: { id: true },
  });
  if (!expired.length) return 0;
  const deleted = await prisma.reportEvidence.deleteMany({
    where: { id: { in: expired.map((item) => item.id) } },
  });
  return deleted.count;
}

function contentScopeWhere(universityId: string) {
  return {
    OR: [
      { scope: "LOCAL" as const, universityId },
      { scope: "GLOBAL" as const, universityId: null },
    ],
  };
}

async function captureEvidence(
  tx: Prisma.TransactionClient,
  viewer: CampusViewer,
  input: ReportInput,
): Promise<EvidencePayload> {
  const baseContext = {
    viewerUniversityId: viewer.university.id,
    reporterId: viewer.id,
    capturedAt: new Date().toISOString(),
  } satisfies Prisma.InputJsonObject;

  if (input.subjectType === "POST") {
    const post = await tx.post.findFirst({
      where: { id: input.subjectId, status: "ACTIVE", ...contentScopeWhere(viewer.university.id) },
      select: { id: true, authorId: true, universityId: true, scope: true, type: true, content: true, imageUrl: true, tags: true, createdAt: true },
    });
    if (!post) throw new ReportSubjectError("Bildirilecek paylaşım bulunamadı.", 404);
    return {
      authorId: post.authorId,
      subjectRelations: { postId: post.id },
      snapshot: { ...post, createdAt: post.createdAt.toISOString(), imageUrl: post.imageUrl },
      context: baseContext,
    };
  }

  if (input.subjectType === "REPLY") {
    const reply = await tx.postReply.findFirst({
      where: {
        id: input.subjectId,
        status: "ACTIVE",
        post: { status: "ACTIVE", ...contentScopeWhere(viewer.university.id) },
      },
      select: { id: true, authorId: true, postId: true, content: true, createdAt: true, post: { select: { universityId: true, scope: true } } },
    });
    if (!reply) throw new ReportSubjectError("Bildirilecek yanıt bulunamadı.", 404);
    return {
      authorId: reply.authorId,
      subjectRelations: { replyId: reply.id },
      snapshot: { id: reply.id, authorId: reply.authorId, postId: reply.postId, content: reply.content, createdAt: reply.createdAt.toISOString() },
      context: { ...baseContext, postId: reply.postId, postScope: reply.post.scope, postUniversityId: reply.post.universityId },
    };
  }

  if (input.subjectType === "RESOURCE") {
    const resource = await tx.resource.findFirst({
      where: { id: input.subjectId, status: "ACTIVE", ...contentScopeWhere(viewer.university.id) },
      select: { id: true, ownerId: true, universityId: true, scope: true, title: true, description: true, category: true, courseCode: true, url: true, fileUrl: true, fileName: true, mimeType: true, createdAt: true },
    });
    if (!resource) throw new ReportSubjectError("Bildirilecek kaynak bulunamadı.", 404);
    return {
      authorId: resource.ownerId,
      subjectRelations: { resourceId: resource.id },
      snapshot: { ...resource, createdAt: resource.createdAt.toISOString() },
      context: baseContext,
    };
  }

  if (input.subjectType === "EVENT") {
    const event = await tx.event.findFirst({
      where: { id: input.subjectId, status: "ACTIVE", publicationStatus: "PUBLISHED", ...contentScopeWhere(viewer.university.id) },
      select: { id: true, createdById: true, universityId: true, scope: true, originType: true, title: true, description: true, organizer: true, location: true, startsAt: true, endsAt: true, canonicalUrl: true, createdAt: true },
    });
    if (!event) throw new ReportSubjectError("Bildirilecek etkinlik bulunamadı.", 404);
    return {
      authorId: event.createdById,
      subjectRelations: { eventId: event.id },
      snapshot: {
        ...event,
        startsAt: event.startsAt.toISOString(),
        endsAt: event.endsAt?.toISOString() || null,
        createdAt: event.createdAt.toISOString(),
      },
      context: baseContext,
    };
  }

  if (input.subjectType === "COMMUNITY") {
    const community = await tx.community.findFirst({
      where: { id: input.subjectId, universityId: viewer.university.id, status: "ACTIVE" },
      select: { id: true, createdById: true, universityId: true, name: true, description: true, category: true, createdAt: true },
    });
    if (!community) throw new ReportSubjectError("Bildirilecek topluluk bulunamadı.", 404);
    return {
      authorId: community.createdById,
      subjectRelations: { communityId: community.id },
      snapshot: { ...community, createdAt: community.createdAt.toISOString() },
      context: baseContext,
    };
  }

  if (input.subjectType === "MESSAGE") {
    const message = await tx.directMessage.findFirst({
      where: {
        id: input.subjectId,
        status: "ACTIVE",
        conversation: {
          universityId: viewer.university.id,
          connection: { status: "ACCEPTED", OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }] },
        },
      },
      select: {
        id: true,
        senderId: true,
        conversationId: true,
        body: true,
        createdAt: true,
        conversation: { select: { connectionId: true, connection: { select: { requesterId: true, recipientId: true } } } },
      },
    });
    if (!message) throw new ReportSubjectError("Bildirilecek mesaj bulunamadı.", 404);
    if (message.senderId === viewer.id) throw new ReportSubjectError("Kendi mesajını bildiremezsin.", 400);
    return {
      authorId: message.senderId,
      subjectRelations: { messageId: message.id },
      snapshot: { id: message.id, senderId: message.senderId, conversationId: message.conversationId, body: message.body, createdAt: message.createdAt.toISOString() },
      context: {
        ...baseContext,
        connectionId: message.conversation.connectionId,
        requesterId: message.conversation.connection.requesterId,
        recipientId: message.conversation.connection.recipientId,
      },
    };
  }

  if (input.subjectId === viewer.id) throw new ReportSubjectError("Kendi profilini bildiremezsin.", 400);
  const user = await tx.user.findFirst({
    where: { id: input.subjectId, universityId: viewer.university.id, accountStatus: "ACTIVE", onboardingCompletedAt: { not: null } },
    select: { id: true, name: true, headline: true, bio: true, faculty: true, department: true, campusRole: true, campusMembershipStatus: true, skills: true, createdAt: true },
  });
  if (!user) throw new ReportSubjectError("Bildirilecek profil bulunamadı.", 404);
  return {
    authorId: user.id,
    subjectRelations: { reportedUserId: user.id },
    snapshot: { ...user, createdAt: user.createdAt.toISOString() },
    context: baseContext,
  };
}

export async function createReportWithEvidence(viewer: CampusViewer, input: ReportInput) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const existing = await tx.contentReport.findFirst({
      where: {
        reporterId: viewer.id,
        subjectType: input.subjectType,
        subjectId: input.subjectId,
        status: { in: ["OPEN", "REVIEWED"] },
      },
      select: { id: true },
    });
    if (existing) throw new ReportSubjectError("Bu içerik için bildirimin zaten inceleniyor.", 409);

    const evidence = await captureEvidence(tx, viewer, input);
    const capturedAt = new Date();
    const contentHash = evidenceHash(evidence.snapshot, evidence.context);
    const integritySignature = evidenceSignature({
      subjectType: input.subjectType as ReportSubjectType,
      subjectId: input.subjectId,
      contentHash,
      capturedAt,
    });
    const report = await tx.contentReport.create({
      data: {
        reporterId: viewer.id,
        universityId: viewer.university.id,
        subjectType: input.subjectType as ReportSubjectType,
        subjectId: input.subjectId,
        ...evidence.subjectRelations,
        reason: input.reason,
        details: input.details || null,
        evidence: {
          create: {
            subjectType: input.subjectType as ReportSubjectType,
            subjectId: input.subjectId,
            authorId: evidence.authorId,
            ...evidence.subjectRelations,
            snapshot: evidence.snapshot,
            context: evidence.context,
            contentHash,
            integritySignature,
            signatureVersion: 1,
            capturedAt,
            retentionUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          },
        },
      },
      select: { id: true, createdAt: true },
    });

    return report;
  });
}
