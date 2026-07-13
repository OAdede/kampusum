import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { profileInputSchema } from "@/lib/validators";
import { requireApiViewer } from "@/lib/viewer";

export async function PATCH(request: Request) {
  const viewer = await requireApiViewer();
  if (!viewer) return noStoreJson({ error: "Oturum gerekli." }, { status: 401 });
  const rateLimit = checkRateLimit(`${viewer.id}:profile:update`, 10, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, profileInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      await getPrisma().user.update({
        where: { id: viewer.id },
        data: {
          headline: parsed.data.headline,
          department: parsed.data.department,
          portfolioUrl: parsed.data.portfolioUrl || null,
          bio: parsed.data.bio,
          skills: parsed.data.skills,
        },
      });
    } else {
      await updateDemoState((state) => {
        state.profile = {
          ...state.profile,
          headline: parsed.data.headline,
          department: parsed.data.department,
          portfolioUrl: parsed.data.portfolioUrl,
          bio: parsed.data.bio,
          skills: parsed.data.skills,
        };
      });
    }
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Profile update failed", error);
    return noStoreJson({ error: "Profil kaydedilemedi. Yeniden deneyin." }, { status: 500 });
  }
}
