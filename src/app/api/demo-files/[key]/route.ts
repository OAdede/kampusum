import { isDemoModeEnabled } from "@/auth";
import { readDemoFile } from "@/lib/demo-store";

const contentTypes: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  if (!isDemoModeEnabled()) return new Response(null, { status: 404 });
  const { key } = await params;
  const bytes = await readDemoFile(key);
  if (!bytes) return new Response(null, { status: 404 });

  const extension = key.split(".").pop()?.toLowerCase() || "";
  const isImage = ["png", "jpg", "jpeg", "webp"].includes(extension);
  const body = Uint8Array.from(bytes).buffer;
  return new Response(body, {
    headers: {
      "Cache-Control": "private, max-age=3600",
      "Content-Type": contentTypes[extension] || "application/octet-stream",
      "Content-Disposition": `${isImage ? "inline" : "attachment"}; filename="kampusum.${extension || "bin"}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
