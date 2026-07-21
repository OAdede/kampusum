import "server-only";

import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { getPrisma } from "@/lib/prisma";

type ReviewEventCandidateInput = {
  candidateId: string;
  action: "APPROVE" | "REJECT";
  rejectionReason: string;
  reviewerId: string;
  universityId?: string;
};

export class EventCandidateReviewError extends Error {
  constructor(
    message: string,
    readonly status: 404 | 409,
  ) {
    super(message);
    this.name = "EventCandidateReviewError";
  }
}

export async function reviewEventCandidate(input: ReviewEventCandidateInput) {
  return getPrisma().$transaction(async (tx) => {
    const candidate = await tx.eventCandidate.findFirst({
      where: {
        id: input.candidateId,
        status: "PENDING_REVIEW",
        ...(input.universityId ? { universityId: input.universityId } : {}),
      },
    });
    if (!candidate) {
      throw new EventCandidateReviewError("Bekleyen etkinlik adayı bulunamadı.", 404);
    }

    const reviewedAt = new Date();
    if (input.action === "APPROVE" && candidate.startsAt < reviewedAt) {
      throw new EventCandidateReviewError("Tarihi geçmiş bir etkinlik yayınlanamaz.", 409);
    }
    const claimed = await tx.eventCandidate.updateMany({
      where: { id: candidate.id, status: "PENDING_REVIEW" },
      data: {
        status: input.action === "APPROVE" ? "APPROVED" : "REJECTED",
        reviewedById: input.reviewerId,
        reviewedAt,
        rejectionReason: input.action === "REJECT" ? input.rejectionReason : null,
      },
    });
    if (claimed.count !== 1) {
      throw new EventCandidateReviewError("Etkinlik adayı başka bir işlem tarafından değerlendirildi.", 409);
    }

    if (input.action === "REJECT") {
      return { status: "REJECTED" as const, candidateId: candidate.id, eventId: null };
    }

    const duplicate = await tx.event.findUnique({
      where: { fingerprint: candidate.fingerprint },
      select: { id: true },
    });
    if (duplicate) {
      await tx.eventCandidate.update({
        where: { id: candidate.id },
        data: {
          status: "DUPLICATE",
          rejectionReason: "Aynı etkinlik daha önce yayınlanmış.",
        },
      });
      return { status: "DUPLICATE" as const, candidateId: candidate.id, eventId: duplicate.id };
    }

    const event = await tx.event.create({
      data: {
        universityId: candidate.universityId,
        createdById: input.reviewerId,
        scope: "LOCAL",
        originType: "OFFICIAL_IMPORT",
        publicationStatus: "PUBLISHED",
        sourceId: candidate.sourceId,
        sourceCandidateId: candidate.id,
        canonicalUrl: candidate.canonicalUrl,
        fingerprint: candidate.fingerprint,
        lastSyncedAt: reviewedAt,
        title: candidate.title,
        description: candidate.description,
        organizer: candidate.organizer,
        category: "Resmî etkinlik",
        location: candidate.location,
        startsAt: candidate.startsAt,
        endsAt: candidate.endsAt,
        coverColor: "blue",
        tags: ["Resmî kaynak"],
      },
      select: { id: true, title: true, createdAt: true },
    });

    await recordAdminAuditEvent(tx, {
      action: "EVENT_CREATED",
      actorId: input.reviewerId,
      actorLabel: "Kampüsüm yöneticisi",
      title: "Resmî etkinlik adayını yayınladı",
      detail: event.title,
      subjectType: "EVENT",
      subjectId: event.id,
      subjectLabel: event.title,
      universityId: candidate.universityId,
      occurredAt: event.createdAt,
      metadata: { origin: "OFFICIAL_IMPORT", candidateId: candidate.id },
    });

    return { status: "APPROVED" as const, candidateId: candidate.id, eventId: event.id };
  });
}
