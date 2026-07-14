import { noStoreJson } from "@/lib/api";
import { getUnreadMessageCount } from "@/lib/social-data";
import { requireCampusViewer } from "@/lib/viewer";

export async function GET() {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  try {
    return noStoreJson({ success: true, count: await getUnreadMessageCount(viewer) });
  } catch (error) {
    console.error("Unread message count failed", error);
    return noStoreJson({ error: "Okunmamış mesaj sayısı alınamadı." }, { status: 500 });
  }
}
