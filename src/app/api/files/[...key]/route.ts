import { GetObjectCommand } from "@aws-sdk/client-s3";
import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { getR2ClientForServer, isR2Configured } from "@/lib/r2";
import { checkRateLimit } from "@/lib/rate-limit";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { isCampusFileKeyAllowed } from "@/lib/tenant-security";
import { requireCampusExperienceViewer } from "@/lib/viewer";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const viewer = await requireCampusExperienceViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  if (!isR2Configured()) return noStoreJson({ error: "Dosya depolama servisi kullanılamıyor." }, { status: 503 });
  if (!hasDatabaseConfig()) return noStoreJson({ error: "Dosya kaydı kullanılamıyor." }, { status: 503 });

  const segments = (await params).key;
  if (!isCampusFileKeyAllowed(viewer.university.slug, segments)) {
    return noStoreJson({ error: "Bu dosyaya erişim yetkin yok." }, { status: 403 });
  }

  const rateLimit = await checkRateLimit(`${viewer.id}:files:read`, 180, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const key = segments.join("/");
  const storedObject = await getPrisma().storedObject.findFirst({
    where: {
      key,
      universityId: viewer.university.id,
      status: "ACTIVE",
    },
    select: { id: true },
  });
  if (!storedObject) return noStoreJson({ error: "Dosya bulunamadı." }, { status: 404 });

  try {
    const object = await getR2ClientForServer().send(new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
    }));
    if (!object.Body) return noStoreJson({ error: "Dosya bulunamadı." }, { status: 404 });

    return new Response(object.Body.transformToWebStream(), {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "Content-Type": object.ContentType || "application/octet-stream",
        ...(object.ContentLength ? { "Content-Length": String(object.ContentLength) } : {}),
        ...(object.ContentDisposition ? { "Content-Disposition": object.ContentDisposition } : {}),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const statusCode = typeof error === "object" && error && "$metadata" in error
      ? (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
      : undefined;
    if (statusCode === 404) return noStoreJson({ error: "Dosya bulunamadı." }, { status: 404 });
    console.error("R2 protected read failed", error);
    return noStoreJson({ error: "Dosya açılamadı." }, { status: 500 });
  }
}
