import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { requireCampusModeratorViewer } from "@/lib/access-control";
import { EventCandidateReviewError, reviewEventCandidate } from "@/lib/event-candidate-review";
import { hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema, eventCandidateModerationSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ candidateId: string }> },
) {
  const viewer = await requireCampusModeratorViewer();
  if (!viewer) return noStoreJson({ error: "Moderatör yetkisi gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  const candidateId = entityIdSchema.safeParse((await params).candidateId);
  if (!candidateId.success) return noStoreJson({ error: candidateId.error.issues[0]?.message }, { status: 400 });
  const parsed = await parseJsonBody(request, eventCandidateModerationSchema);
  if (!parsed.success) return parsed.response;
  const rateLimit = await checkRateLimit(`${viewer.id}:moderation:event-candidates:update`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    const result = await reviewEventCandidate({
      candidateId: candidateId.data,
      action: parsed.data.action,
      rejectionReason: parsed.data.rejectionReason,
      reviewerId: viewer.id,
      universityId: viewer.systemRole === "ADMIN" ? undefined : viewer.university.id,
    });
    return noStoreJson({ success: true, data: result });
  } catch (error) {
    if (error instanceof EventCandidateReviewError) {
      return noStoreJson({ error: error.message }, { status: error.status });
    }
    console.error("Event candidate moderation failed", error);
    return noStoreJson({ error: "Etkinlik adayı işlenemedi." }, { status: 500 });
  }
}
