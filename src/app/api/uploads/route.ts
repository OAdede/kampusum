import { isDemoModeEnabled } from "@/auth";
import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { saveDemoFile } from "@/lib/demo-store";
import { FILE_CONSTRAINTS, validateFileContent, validateFileMetadata } from "@/lib/file-validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { isR2Configured, uploadToR2 } from "@/lib/r2";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) {
    return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:uploads:create`, 8, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > FILE_CONSTRAINTS.maxSize + 512 * 1024) {
    return noStoreJson({ error: "Dosya boyutu 10 MB sınırını aşıyor." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return noStoreJson({ error: "Dosya isteği okunamadı." }, { status: 400 });
  }
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return noStoreJson({ error: "Bir dosya seçin." }, { status: 400 });
  }

  const metadata = { name: file.name, size: file.size, type: file.type };
  const validation = validateFileMetadata(metadata);
  if (!validation.valid) {
    return noStoreJson({ error: validation.error }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentValidation = validateFileContent(bytes, metadata);
  if (!contentValidation.valid) {
    return noStoreJson({ error: contentValidation.error }, { status: 400 });
  }

  if (!isR2Configured()) {
    if (!isDemoModeEnabled()) {
      return noStoreJson(
        { error: "Dosya depolama servisi yapılandırılmamış." },
        { status: 503 },
      );
    }

    const result = await saveDemoFile(bytes, metadata, viewer.id);
    return noStoreJson({
      success: true,
      demo: true,
      data: {
        fileUrl: result.fileUrl,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      },
    });
  }

  try {
    const result = await uploadToR2(bytes, metadata, viewer.university.slug, viewer.id);

    return noStoreJson({
      success: true,
      data: {
        fileUrl: result.fileUrl,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      },
    });
  } catch (error) {
    console.error("R2 upload failed", error);
    return noStoreJson(
      { error: "Dosya yüklenemedi. Lütfen yeniden deneyin." },
      { status: 500 },
    );
  }
}
