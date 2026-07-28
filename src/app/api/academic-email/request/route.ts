import { createHash, randomBytes } from "node:crypto";

import { isAcademicEmailDeliveryConfigured, sendAcademicEmailVerification } from "@/lib/academic-email-service";
import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { logServerEvent } from "@/lib/observability";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { academicEmailRequestSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

const verificationLifetimeMs = 30 * 60_000;

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return noStoreJson({ error: "E-posta doğrulaması yalnızca canlı hesaplarda kullanılabilir." }, { status: 503 });
  }
  if (!isAcademicEmailDeliveryConfigured()) {
    return noStoreJson({ error: "E-posta doğrulama servisi henüz etkin değil." }, { status: 503 });
  }

  const userRateLimit = await checkRateLimit(
    `${viewer.id}:academic-email:request`,
    3,
    60 * 60_000,
    { failureMode: "deny" },
  );
  if (userRateLimit.unavailable) {
    return noStoreJson(
      { error: "Güvenli doğrulama kontrolü şu anda kullanılamıyor. Biraz sonra yeniden deneyin." },
      { status: 503, headers: { "Retry-After": String(userRateLimit.retryAfter) } },
    );
  }
  if (!userRateLimit.allowed) return rateLimitedJson(userRateLimit.retryAfter);

  const parsed = await parseJsonBody(request, academicEmailRequestSchema);
  if (!parsed.success) return parsed.response;
  const email = parsed.data.email;
  const emailHash = sha256(email);
  const emailRateLimit = await checkRateLimit(
    `academic-email:${emailHash}:request`,
    5,
    24 * 60 * 60_000,
    { failureMode: "deny" },
  );
  if (emailRateLimit.unavailable) {
    return noStoreJson(
      { error: "Güvenli doğrulama kontrolü şu anda kullanılamıyor. Biraz sonra yeniden deneyin." },
      { status: 503, headers: { "Retry-After": String(emailRateLimit.retryAfter) } },
    );
  }
  if (!emailRateLimit.allowed) return rateLimitedJson(emailRateLimit.retryAfter);

  const prisma = getPrisma();
  const [verifiedOwner, pendingOwner] = await Promise.all([
    prisma.user.findFirst({ where: { academicEmail: email }, select: { id: true } }),
    prisma.academicEmailVerification.findUnique({ where: { email }, select: { userId: true } }),
  ]);
  if ((verifiedOwner && verifiedOwner.id !== viewer.id) || (pendingOwner && pendingOwner.userId !== viewer.id)) {
    return noStoreJson({ error: "Bu akademik e-posta başka bir hesapta kullanılıyor." }, { status: 409 });
  }
  if (viewer.academicEmail === email && viewer.academicEmailVerifiedAt) {
    return noStoreJson({ success: true, alreadyVerified: true });
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + verificationLifetimeMs);

  try {
    await prisma.academicEmailVerification.upsert({
      where: { userId: viewer.id },
      create: { userId: viewer.id, email, tokenHash, expiresAt },
      update: { email, tokenHash, expiresAt },
    });

    const verificationUrl = new URL("/api/academic-email/verify", request.url);
    verificationUrl.searchParams.set("token", token);
    await sendAcademicEmailVerification({
      to: email,
      verificationUrl: verificationUrl.toString(),
      idempotencyKey: `academic-email-${tokenHash}`,
    });

    return noStoreJson({ success: true });
  } catch (error) {
    // Roll the pending token back so a delivery failure cannot leave a live
    // verification link behind. A failed rollback is itself reportable.
    await prisma.academicEmailVerification
      .deleteMany({ where: { userId: viewer.id, tokenHash } })
      .catch((cleanupError: unknown) => {
        logServerEvent("error", "academic_email.token_rollback_failed", { userId: viewer.id }, cleanupError);
      });
    logServerEvent("error", "academic_email.request_failed", { userId: viewer.id }, error);
    return noStoreJson({ error: "Doğrulama e-postası gönderilemedi. Biraz sonra yeniden deneyin." }, { status: 502 });
  }
}
