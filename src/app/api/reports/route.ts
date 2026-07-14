import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { createReportWithEvidence, ReportSubjectError } from "@/lib/reporting";
import { reportInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (viewer.id === "demo-student") return noStoreJson({ success: true, demo: true }, { status: 201 });
  if (!hasDatabaseConfig()) return noStoreJson({ error: "Bildirim canlı hesaplarda kullanılabilir." }, { status: 503 });

  const rateLimit = await checkRateLimit(`${viewer.id}:reports:create`, 12, 24 * 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, reportInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    const report = await createReportWithEvidence(viewer, parsed.data);
    return noStoreJson({ success: true, data: { id: report.id } }, { status: 201 });
  } catch (error) {
    if (error instanceof ReportSubjectError) {
      return noStoreJson({ error: error.message }, { status: error.status });
    }
    const isDuplicate = error instanceof Error && error.message.includes("Unique constraint");
    if (isDuplicate) return noStoreJson({ error: "Bu içeriği daha önce bildirdin." }, { status: 409 });
    console.error("Content report snapshot failed", error);
    return noStoreJson({ error: "Bildirim ve kanıt kaydı oluşturulamadı." }, { status: 500 });
  }
}
