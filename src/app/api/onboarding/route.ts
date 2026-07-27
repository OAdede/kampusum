import { findUniversityByExternalId } from "@/data/universities";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/lib/policies";
import { checkRateLimit } from "@/lib/rate-limit";
import { bootstrapUniversity } from "@/lib/university-bootstrap";
import { universityDetails } from "@/lib/universities";
import { onboardingInputSchema } from "@/lib/validators";
import { requireApiViewer } from "@/lib/viewer";

class OnboardingAlreadyCompletedError extends Error {}

export async function POST(request: Request) {
  const viewer = await requireApiViewer();
  if (!viewer) return noStoreJson({ error: "Oturum gerekli." }, { status: 401 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Kampüs profili için veritabanı bağlantısı gerekli." }, { status: 503 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:onboarding`, 8, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const parsed = await parseJsonBody(request, onboardingInputSchema);
  if (!parsed.success) return parsed.response;

  const catalogItem = findUniversityByExternalId(parsed.data.universityExternalId);
  if (!catalogItem) {
    return noStoreJson({ error: "Seçilen üniversite YÖK Atlas kataloğunda bulunamadı." }, { status: 400 });
  }

  const university = universityDetails(catalogItem);
  const now = new Date();

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({
        where: { id: viewer.id },
        select: { onboardingCompletedAt: true, universityId: true },
      });
      // Onboarding is first-login only; /baslangic already redirects a finished
      // account away. Enforcing it here too stops a direct POST from silently
      // moving an account (and its content) to another campus, which would put
      // the account outside the moderation scope its reports were filed under.
      if (existingUser?.onboardingCompletedAt && existingUser.universityId) {
        throw new OnboardingAlreadyCompletedError();
      }
      const campus = await tx.university.upsert({
        where: { externalId: university.externalId },
        create: university,
        update: {
          name: university.name,
          slug: university.slug,
          location: university.location,
          isActive: true,
        },
        select: { id: true, externalId: true, name: true, slug: true, location: true },
      });

      const user = await tx.user.update({
        where: { id: viewer.id },
        data: {
          universityId: campus.id,
          campusRole: parsed.data.campusRole,
          campusMembershipStatus: "SELF_DECLARED",
          faculty: parsed.data.faculty || null,
          department: parsed.data.department,
          graduationYear: parsed.data.graduationYear || null,
          onboardingCompletedAt: now,
          termsAcceptedAt: now,
          privacyAcceptedAt: now,
          termsVersion: TERMS_VERSION,
          privacyVersion: PRIVACY_VERSION,
        },
        select: { id: true },
      });

      await Promise.all([
        tx.post.updateMany({
          where: { authorId: user.id, universityId: null },
          data: { universityId: campus.id },
        }),
        tx.resource.updateMany({
          where: { ownerId: user.id, universityId: null },
          data: { universityId: campus.id },
        }),
        tx.userVerification.upsert({
          where: {
            userId_type_issuer: {
              userId: user.id,
              type: "LINKEDIN_ACCOUNT",
              issuer: "LINKEDIN",
            },
          },
          create: {
            userId: user.id,
            type: "LINKEDIN_ACCOUNT",
            issuer: "LINKEDIN",
            status: "VERIFIED",
            verifiedAt: now,
          },
          update: { status: "VERIFIED", verifiedAt: now, revokedAt: null },
        }),
        tx.userVerification.upsert({
          where: {
            userId_type_issuer: {
              userId: user.id,
              type: "SELF_DECLARED_UNIVERSITY",
              issuer: "KAMPUSUM",
            },
          },
          create: {
            userId: user.id,
            type: "SELF_DECLARED_UNIVERSITY",
            issuer: "KAMPUSUM",
            status: "VERIFIED",
            verifiedAt: now,
            metadata: { universityId: campus.id, externalId: campus.externalId },
          },
          update: {
            status: "VERIFIED",
            verifiedAt: now,
            revokedAt: null,
            metadata: { universityId: campus.id, externalId: campus.externalId },
          },
        }),
      ]);

      await bootstrapUniversity(tx, campus);

      if (!existingUser?.onboardingCompletedAt) {
        await recordAdminAuditEvent(tx, {
          action: "USER_REGISTERED",
          actorId: viewer.id,
          actorLabel: viewer.name,
          title: "Kampüsüm'e kayıt oldu",
          detail: "Yeni kullanıcı kampüs profilini tamamladı.",
          subjectType: "USER",
          subjectId: viewer.id,
          subjectLabel: viewer.name,
          universityId: campus.id,
          occurredAt: now,
        });
      }

      return campus;
    });

    return noStoreJson({ success: true, data: result });
  } catch (error) {
    if (error instanceof OnboardingAlreadyCompletedError) {
      return noStoreJson(
        { error: "Kampüs profilin zaten tamamlanmış. Üniversite değişikliği için destek ekibine yaz." },
        { status: 409 },
      );
    }
    console.error("Onboarding failed", error);
    return noStoreJson({ error: "Kampüs profilin oluşturulamadı. Lütfen yeniden dene." }, { status: 500 });
  }
}
