import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { downloadFromR2 } from "@/lib/r2";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireApiViewer } from "@/lib/viewer";

function getDownloadName(fileName: string | null, title: string): string {
  const value = (fileName || `${title}.bin`)
    .replace(/[\r\n"\\]/g, "")
    .trim()
    .slice(0, 180);
  return value || "kaynak.bin";
}

function getAsciiFileName(fileName: string): string {
  return fileName
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/["\\]/g, "")
    .slice(0, 180) || "kaynak.bin";
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ resourceId: string }> },
) {
  const viewer = await requireApiViewer();
  if (!viewer) return noStoreJson({ error: "Oturum gerekli." }, { status: 401 });
  const resourceId = entityIdSchema.safeParse((await params).resourceId);
  if (!resourceId.success) return noStoreJson({ error: resourceId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = checkRateLimit(`${viewer.id}:resources:download`, 90, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const prisma = getPrisma();
      const resource = await prisma.resource.findUnique({
        where: { id: resourceId.data },
        select: {
          fileUrl: true,
          url: true,
          fileName: true,
          mimeType: true,
          title: true,
        },
      });

      if (!resource) {
        return noStoreJson({ error: "Kaynak bulunamadı." }, { status: 404 });
      }

      if (resource.fileUrl) {
        const object = await downloadFromR2(resource.fileUrl);
        await prisma.resource.update({
          where: { id: resourceId.data },
          data: { downloadCount: { increment: 1 } },
        });

        const fileName = getDownloadName(resource.fileName, resource.title);
        const bytes = object.bytes.buffer.slice(
          object.bytes.byteOffset,
          object.bytes.byteOffset + object.bytes.byteLength,
        ) as ArrayBuffer;

        return new Response(bytes, {
          status: 200,
          headers: {
            "Cache-Control": "private, no-store, max-age=0",
            "Content-Disposition": `attachment; filename="${getAsciiFileName(fileName)}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
            "Content-Length": String(object.bytes.byteLength),
            "Content-Type": object.contentType || resource.mimeType || "application/octet-stream",
            "X-Content-Type-Options": "nosniff",
            "X-File-Name": encodeURIComponent(fileName),
          },
        });
      }

      await prisma.resource.update({
        where: { id: resourceId.data },
        data: { downloadCount: { increment: 1 } },
      });
      return noStoreJson({ success: true, data: { url: resource.fileUrl || resource.url } });
    }

    const url = await updateDemoState((state) => {
      const resource = state.resources.find((item) => item.id === resourceId.data);
      if (!resource) return undefined;
      resource.downloads += 1;
      return resource.url;
    });
    return noStoreJson({ success: true, demo: true, data: { url: url || null } });
  } catch (error) {
    console.error("Resource download registration failed", error);
    return noStoreJson({ error: "Kaynak açılamadı." }, { status: 500 });
  }
}
