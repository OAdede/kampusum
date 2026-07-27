import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { getUnreadMessageCount } from "@/lib/social-data";
import { requireCampusViewer } from "@/lib/viewer";

export async function GET() {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  // The topbar polls this at most every 20s (plus focus/read refreshes), so the
  // ceiling only trips on scripted abuse of the per-user message count query.
  const rateLimit = await checkRateLimit(`${viewer.id}:messages:unread`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  try {
    return noStoreJson({ success: true, count: await getUnreadMessageCount(viewer) });
  } catch (error) {
    console.error("Unread message count failed", error);
    return noStoreJson({ error: "Okunmamış mesaj sayısı alınamadı." }, { status: 500 });
  }
}
