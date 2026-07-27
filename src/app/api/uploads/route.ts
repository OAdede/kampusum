import { isDemoModeEnabled } from "@/auth";
import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { saveDemoFile } from "@/lib/demo-store";
import { FILE_CONSTRAINTS, validateFileContent, validateFileMetadata } from "@/lib/file-validation";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { logServerEvent } from "@/lib/observability";
import { checkRateLimit } from "@/lib/rate-limit";
import { deleteFromR2, isR2Configured, uploadToR2 } from "@/lib/r2";
import { requireCampusViewer } from "@/lib/viewer";

export async function POST(request: Request) {
  // Reject cross-origin callers before the multipart body is read or the
  // viewer's upload quota is consumed.
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;

  const viewer = await requireCampusViewer();
  if (!viewer) {
    return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:uploads:create`, 8, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > FILE_CONSTRAINTS.maxSize + 512 * 1024) {
    return noStoreJson({ error: "Dosya boyutu 4 MB sınırını aşıyor." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return noStoreJson({ error: "Dosya isteği okunamadı." }, { status: 400 });
  }
  const file = formData.get("file");
  const purpose = formData.get("purpose");

  if (!(file instanceof File)) {
    return noStoreJson({ error: "Bir dosya seçin." }, { status: 400 });
  }
  if (purpose !== "POST_IMAGE" && purpose !== "RESOURCE") {
    return noStoreJson({ error: "Dosya kullanım amacı geçersiz." }, { status: 400 });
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

  if (!hasDatabaseConfig()) {
    return noStoreJson({ error: "Dosya kaydı için veritabanı bağlantısı gerekli." }, { status: 503 });
  }

  let uploadedKey: string | null = null;
  try {
    const result = await uploadToR2(bytes, metadata, viewer.university.slug, viewer.id);
    uploadedKey = result.key;
    const storedObject = await getPrisma().storedObject.create({
      data: {
        key: result.key,
        ownerId: viewer.id,
        universityId: viewer.university.id,
        purpose,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      },
      select: { id: true },
    });

    return noStoreJson({
      success: true,
      data: {
        storedObjectId: storedObject.id,
        fileUrl: result.fileUrl,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      },
    });
  } catch (error) {
    if (uploadedKey) {
      try {
        await deleteFromR2(uploadedKey);
      } catch (cleanupError) {
        logServerEvent("error", "upload.orphan_cleanup_failed", {
          userId: viewer.id,
          universityId: viewer.university.id,
        }, cleanupError);
      }
    }
    logServerEvent("error", "upload.failed", {
      userId: viewer.id,
      universityId: viewer.university.id,
      purpose,
    }, error);
    return noStoreJson(
      { error: "Dosya yüklenemedi. Lütfen yeniden deneyin." },
      { status: 500 },
    );
  }
}
