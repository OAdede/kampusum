import "server-only";

import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { getPrisma } from "@/lib/prisma";
import { deleteR2Prefix, isR2Configured } from "@/lib/r2";
import type { OnboardedViewer } from "@/lib/viewer";

const deletionJobPayloadSchema = z.object({ deletionRequestId: z.string().min(1).max(128) }).strict();

export class AccountDeletionBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountDeletionBlockedError";
  }
}

export async function requestAccountDeletion(viewer: OnboardedViewer) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: viewer.id },
      select: { accountStatus: true, role: true },
    });
    if (!user || !["ACTIVE", "SUSPENDED", "DELETION_PENDING"].includes(user.accountStatus)) {
      throw new Error("Account is not eligible for deletion.");
    }

    if (user.role === "ADMIN") {
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT u."id"
        FROM "users" u
        WHERE u."role" = 'ADMIN'
          AND u."accountStatus" = 'ACTIVE'
          AND EXISTS (SELECT 1 FROM "accounts" a WHERE a."userId" = u."id")
        FOR UPDATE
      `;
      const otherActiveHumanAdminCount = await tx.user.count({
        where: {
          id: { not: viewer.id },
          role: "ADMIN",
          accountStatus: "ACTIVE",
          accounts: { some: {} },
        },
      });
      if (otherActiveHumanAdminCount === 0) {
        throw new AccountDeletionBlockedError(
          "Son aktif yönetici hesabı silinemez. Önce başka bir gerçek kullanıcıya yönetici rolü verin.",
        );
      }
    }

    const alreadyPending = user.accountStatus === "DELETION_PENDING";
    if (!alreadyPending) {
      const transitioned = await tx.user.updateMany({
        where: { id: viewer.id, accountStatus: { in: ["ACTIVE", "SUSPENDED"] } },
        data: { accountStatus: "DELETION_PENDING" },
      });
      if (transitioned.count !== 1) throw new Error("Account deletion state changed concurrently.");
    }

    // Revoke any live database sessions in the same transaction that moves the
    // account to DELETION_PENDING, so a pending-deletion account cannot keep
    // acting through an existing cookie before the background job runs. Runs
    // unconditionally (including re-requests) and stays idempotent; FINALIZE
    // deletes sessions again for accounts that authenticate in the interim.
    await tx.session.deleteMany({ where: { userId: viewer.id } });

    const existingRequest = await tx.accountDeletionRequest.findUnique({
      where: { userId: viewer.id },
      select: { id: true, state: true, requestedAt: true },
    });
    const request = alreadyPending && existingRequest
      ? existingRequest
      : await tx.accountDeletionRequest.upsert({
          where: { userId: viewer.id },
          create: {
            userId: viewer.id,
            universitySlug: viewer.university.slug,
          },
          update: {
            state: "DELETION_PENDING",
            currentStep: "CONTENT_CLEANUP",
            universitySlug: viewer.university.slug,
            requestedAt: new Date(),
            startedAt: null,
            completedAt: null,
            attempts: 0,
            lastError: null,
          },
          select: { id: true, state: true, requestedAt: true },
        });

    const idempotencyKey = `account-deletion:${viewer.id}`;
    const existingJob = await tx.backgroundJob.findUnique({
      where: { idempotencyKey },
      select: { id: true, status: true },
    });
    if (!existingJob) {
      await tx.backgroundJob.create({
        data: {
          type: "ACCOUNT_DELETION",
          idempotencyKey,
          payload: { deletionRequestId: request.id },
        },
      });
    } else if (["DEAD_LETTER", "SUCCEEDED"].includes(existingJob.status) && request.state !== "COMPLETED") {
      await tx.backgroundJob.update({
        where: { id: existingJob.id },
        data: {
          status: "PENDING",
          payload: { deletionRequestId: request.id },
          runAt: new Date(),
          attempts: 0,
          lockedAt: null,
          leaseUntil: null,
          lastError: null,
          completedAt: null,
          result: {},
        },
      });
    }

    if (!alreadyPending) {
      await recordAdminAuditEvent(tx, {
        action: "ACCOUNT_DELETION_REQUESTED",
        actorId: viewer.id,
        actorLabel: viewer.name,
        title: "Hesabını silme talebi verdi",
        detail: "Hesap güvenli silme sırasına alındı.",
        subjectType: "USER",
        subjectId: viewer.id,
        subjectLabel: viewer.name,
        universityId: viewer.university.id,
      });
    }

    return request;
  });
}

async function advanceStep(
  requestId: string,
  currentStep: "CONTENT_CLEANUP" | "FILE_CLEANUP" | "MESSAGE_ANONYMIZATION",
  nextStep: "FILE_CLEANUP" | "MESSAGE_ANONYMIZATION" | "FINALIZE",
) {
  const result = await getPrisma().accountDeletionRequest.updateMany({
    where: { id: requestId, currentStep, state: "PROCESSING" },
    data: { currentStep: nextStep, lastError: null },
  });
  if (result.count !== 1) throw new Error(`Account deletion step changed concurrently: ${currentStep}`);
}

export async function processAccountDeletionJob(payload: unknown) {
  const parsed = deletionJobPayloadSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Invalid account deletion job payload.");

  const prisma = getPrisma();
  const request = await prisma.accountDeletionRequest.findUnique({
    where: { id: parsed.data.deletionRequestId },
    select: {
      id: true,
      userId: true,
      state: true,
      currentStep: true,
      universitySlug: true,
      user: { select: { universityId: true } },
    },
  });
  if (!request) throw new Error("Account deletion request not found.");
  if (request.state === "COMPLETED" || request.state === "CANCELLED") {
    return { deletionRequestId: request.id, state: request.state };
  }

  await prisma.accountDeletionRequest.update({
    where: { id: request.id },
    data: {
      state: "PROCESSING",
      startedAt: request.state === "DELETION_PENDING" ? new Date() : undefined,
      attempts: { increment: 1 },
      lastError: null,
    },
  });

  try {
    let step = request.currentStep;

    if (step === "CONTENT_CLEANUP") {
      await prisma.$transaction(async (tx) => {
        const [likedPosts, repliedPosts, memberships] = await Promise.all([
          tx.postLike.findMany({
            where: { userId: request.userId },
            select: { postId: true },
            distinct: ["postId"],
          }),
          tx.postReply.findMany({
            where: { authorId: request.userId },
            select: { postId: true },
            distinct: ["postId"],
          }),
          tx.communityMember.findMany({
            where: { userId: request.userId },
            select: { communityId: true },
            distinct: ["communityId"],
          }),
        ]);

        await tx.storedObject.updateMany({
          where: { ownerId: request.userId, status: "ACTIVE" },
          data: { status: "REVOKED", revokedAt: new Date() },
        });

        await tx.postReply.deleteMany({ where: { authorId: request.userId } });
        await tx.postLike.deleteMany({ where: { userId: request.userId } });
        await tx.postBookmark.deleteMany({ where: { userId: request.userId } });
        await tx.post.deleteMany({ where: { authorId: request.userId } });
        await tx.bookmark.deleteMany({ where: { userId: request.userId } });
        await tx.resource.deleteMany({ where: { ownerId: request.userId } });
        await tx.eventRsvp.deleteMany({ where: { userId: request.userId } });
        await tx.event.updateMany({
          where: { createdById: request.userId, originType: { in: ["ADMIN", "OFFICIAL_IMPORT"] } },
          data: { createdById: null },
        });
        await tx.event.deleteMany({
          where: { createdById: request.userId, originType: { in: ["USER", "COMMUNITY"] } },
        });
        await tx.communityMember.deleteMany({ where: { userId: request.userId } });
        await tx.community.updateMany({ where: { createdById: request.userId }, data: { createdById: null } });
        await tx.scheduleItem.deleteMany({ where: { userId: request.userId } });

        const affectedPostIds = [...new Set([...likedPosts, ...repliedPosts].map(({ postId }) => postId))];
        if (affectedPostIds.length > 0) {
          await tx.$executeRaw(Prisma.sql`
            UPDATE "posts" AS post
            SET
              "likeCount" = (
                SELECT COUNT(*)::INTEGER
                FROM "post_likes" AS post_like
                WHERE post_like."postId" = post."id"
              ),
              "replyCount" = (
                SELECT COUNT(*)::INTEGER
                FROM "post_replies" AS post_reply
                WHERE post_reply."postId" = post."id"
              )
            WHERE post."id" IN (${Prisma.join(affectedPostIds)})
          `);
        }

        const affectedCommunityIds = [...new Set(memberships.map(({ communityId }) => communityId))];
        if (affectedCommunityIds.length > 0) {
          await tx.$executeRaw(Prisma.sql`
            UPDATE "communities" AS community
            SET "memberCount" = (
              SELECT COUNT(*)::INTEGER
              FROM "community_members" AS community_member
              WHERE community_member."communityId" = community."id"
            )
            WHERE community."id" IN (${Prisma.join(affectedCommunityIds)})
          `);
        }
      }, { maxWait: 5_000, timeout: 30_000 });
      await advanceStep(request.id, "CONTENT_CLEANUP", "FILE_CLEANUP");
      step = "FILE_CLEANUP";
    }

    if (step === "FILE_CLEANUP") {
      if (isR2Configured()) {
        if (request.universitySlug) await deleteR2Prefix(`${request.universitySlug}/${request.userId}/`);
        await deleteR2Prefix(`${request.userId}/`);
      }
      await prisma.storedObject.updateMany({
        where: { ownerId: request.userId, status: { not: "DELETED" } },
        data: { status: "DELETED", deletedAt: new Date() },
      });
      await advanceStep(request.id, "FILE_CLEANUP", "MESSAGE_ANONYMIZATION");
      step = "MESSAGE_ANONYMIZATION";
    }

    if (step === "MESSAGE_ANONYMIZATION") {
      await prisma.$transaction(async (tx) => {
        await tx.directMessage.updateMany({ where: { senderId: request.userId }, data: { senderId: null } });
        await tx.notification.updateMany({ where: { actorId: request.userId }, data: { actorId: null } });
        await tx.notification.deleteMany({ where: { userId: request.userId } });
        await tx.contentReport.updateMany({ where: { reporterId: request.userId }, data: { reporterId: null } });
      });
      await advanceStep(request.id, "MESSAGE_ANONYMIZATION", "FINALIZE");
      step = "FINALIZE";
    }

    if (step === "FINALIZE") {
      await prisma.$transaction(async (tx) => {
        await tx.session.deleteMany({ where: { userId: request.userId } });
        await tx.account.deleteMany({ where: { userId: request.userId } });
        await tx.academicEmailVerification.deleteMany({ where: { userId: request.userId } });
        await tx.userVerification.deleteMany({ where: { userId: request.userId } });
        await tx.userBlock.deleteMany({ where: { OR: [{ blockerId: request.userId }, { blockedId: request.userId }] } });
        await tx.connection.updateMany({
          where: { OR: [{ requesterId: request.userId }, { recipientId: request.userId }] },
          data: { status: "DECLINED", respondedAt: new Date() },
        });
        await tx.adminAuditEvent.updateMany({
          where: { actorId: request.userId },
          data: { actorLabel: "Anonimleştirilmiş kullanıcı" },
        });
        await tx.adminAuditEvent.updateMany({
          where: { subjectType: "USER", subjectId: request.userId },
          data: { subjectLabel: "Anonimleştirilmiş kullanıcı" },
        });
        await recordAdminAuditEvent(tx, {
          action: "ACCOUNT_DELETED",
          actorId: request.userId,
          actorLabel: "Anonimleştirilmiş kullanıcı",
          title: "Kampüsüm'den ayrıldı",
          detail: "Hesap silme ve anonimleştirme adımları tamamlandı.",
          subjectType: "USER",
          subjectId: request.userId,
          subjectLabel: "Anonimleştirilmiş kullanıcı",
          universityId: request.user.universityId,
        });
        await tx.user.update({
          where: { id: request.userId },
          data: {
            name: "Silinmiş kullanıcı",
            email: null,
            emailVerified: null,
            academicEmail: null,
            academicEmailVerifiedAt: null,
            image: null,
            headline: null,
            faculty: null,
            department: null,
            studentNo: null,
            graduationYear: null,
            bio: null,
            portfolioUrl: null,
            skills: [],
            accountStatus: "DELETED",
            universityId: null,
            onboardingCompletedAt: null,
            termsAcceptedAt: null,
            privacyAcceptedAt: null,
            termsVersion: null,
            privacyVersion: null,
            suspendedAt: null,
            suspensionReason: null,
            deletedAt: new Date(),
          },
        });
        await tx.accountDeletionRequest.update({
          where: { id: request.id },
          data: { state: "COMPLETED", completedAt: new Date(), lastError: null },
        });
      });
    }

    return { deletionRequestId: request.id, state: "COMPLETED" as const };
  } catch (error) {
    await prisma.accountDeletionRequest.update({
      where: { id: request.id },
      data: {
        state: "FAILED_RETRYABLE",
        lastError: error instanceof Error ? error.message.slice(0, 2000) : "Unknown deletion error",
      },
    });
    throw error;
  }
}
