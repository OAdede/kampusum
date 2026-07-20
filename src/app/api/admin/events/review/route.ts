import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { requireActiveAdminViewer } from "@/lib/access-control";
import { EventCandidateReviewError, reviewEventCandidate } from "@/lib/event-candidate-review";
import { hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { adminEventCandidateReviewSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireActiveAdminViewer();
  if (!viewer) {
    return noStoreJson({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  }
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:admin:event-review`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, adminEventCandidateReviewSchema);
  if (!parsed.success) return parsed.response;

  try {
    const result = await reviewEventCandidate({
      ...parsed.data,
      reviewerId: viewer.id,
    });
    return noStoreJson({ success: true, data: result });
  } catch (error) {
    if (error instanceof EventCandidateReviewError) {
      return noStoreJson({ error: error.message }, { status: error.status });
    }
    console.error("Admin event candidate review failed", error);
    return noStoreJson({ error: "Etkinlik adayı işlenemedi." }, { status: 500 });
  }
}
