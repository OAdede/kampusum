import { cookies } from "next/headers";
import { requireActiveAdminViewer } from "@/lib/access-control";
import { recordAdminAuditEvent } from "@/lib/admin-audit";
import {
  ADMIN_STUDENT_PREVIEW_COOKIE,
  ADMIN_STUDENT_PREVIEW_MAX_AGE,
} from "@/lib/admin-student-preview";
import { noStoreJson, parseJsonBody, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { adminStudentPreviewSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const viewer = await requireActiveAdminViewer();
  if (!viewer) return noStoreJson({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  if (!hasDatabaseConfig()) return noStoreJson({ error: "Canlı veritabanı gerekli." }, { status: 503 });

  const rateLimit = await checkRateLimit(`${viewer.id}:admin-student-preview`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, adminStudentPreviewSchema);
  if (!parsed.success) return parsed.response;

  const university = await getPrisma().university.findFirst({
    where: { id: parsed.data.universityId, isActive: true },
    select: { id: true, name: true },
  });
  if (!university) {
    return noStoreJson({ error: "Önizleme için aktif bir üniversite seçin." }, { status: 404 });
  }

  // Preview grants read access to a campus the administrator does not belong to,
  // including protected R2 objects through /api/files. Record who opened which
  // campus so that access is accountable in the platform activity ledger.
  await recordAdminAuditEvent(getPrisma(), {
    action: "ADMIN_STUDENT_PREVIEW",
    actorId: viewer.id,
    actorLabel: viewer.name,
    title: "Öğrenci önizlemesini açtı",
    detail: `${university.name} kampüsü salt okunur öğrenci görünümünde açıldı.`,
    subjectType: "UNIVERSITY",
    subjectId: university.id,
    subjectLabel: university.name,
    universityId: university.id,
    metadata: { universityId: university.id },
  });

  (await cookies()).set(ADMIN_STUDENT_PREVIEW_COOKIE, university.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_STUDENT_PREVIEW_MAX_AGE,
  });

  return noStoreJson({
    success: true,
    data: { universityId: university.id, universityName: university.name, href: "/dashboard" },
  });
}

export async function DELETE(request: Request) {
  const viewer = await requireActiveAdminViewer();
  if (!viewer) return noStoreJson({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  const rateLimit = await checkRateLimit(`${viewer.id}:admin-student-preview`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  (await cookies()).delete(ADMIN_STUDENT_PREVIEW_COOKIE);
  return noStoreJson({ success: true });
}
