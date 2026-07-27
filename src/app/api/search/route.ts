import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { getCampusSearchData } from "@/lib/campus-data";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireCampusExperienceViewer } from "@/lib/viewer";

// Command-palette search data, loaded on demand instead of on every campus
// layout render. The university/tenant scope is derived entirely from the
// authenticated viewer (getCampusSearchData → getCampusExperienceViewer), so a
// client can never request another campus's data. Admins mirror the layout's
// empty-search behaviour; admin-preview and demo viewers get their scoped set.
export async function GET() {
  const viewer = await requireCampusExperienceViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });

  const rateLimit = await checkRateLimit(`${viewer.id}:search:read`, 60, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  const data = viewer.systemRole === "ADMIN"
    ? { people: [], resources: [], events: [], communities: [] }
    : await getCampusSearchData();

  return noStoreJson({ success: true, data });
}
