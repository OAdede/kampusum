import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { deleteR2Prefix, isR2Configured } from "@/lib/r2";
import { profileInputSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

export async function PATCH(request: Request) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const rateLimit = await checkRateLimit(`${viewer.id}:profile:update`, 10, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  const parsed = await parseJsonBody(request, profileInputSchema);
  if (!parsed.success) return parsed.response;

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      await getPrisma().user.update({
        where: { id: viewer.id },
        data: {
          headline: parsed.data.headline,
          faculty: parsed.data.faculty || null,
          department: parsed.data.department,
          graduationYear: parsed.data.graduationYear || null,
          campusRole: parsed.data.campusRole,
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
          faculty: parsed.data.faculty,
          department: parsed.data.department,
          graduationYear: parsed.data.graduationYear || null,
          campusRole: parsed.data.campusRole,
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

export async function DELETE() {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const rateLimit = await checkRateLimit(`${viewer.id}:profile:delete`, 3, 60 * 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (isR2Configured() && viewer.id !== "demo-student") {
      await deleteR2Prefix(`${viewer.university.slug}/${viewer.id}/`);
      await deleteR2Prefix(`${viewer.id}/`);
    }
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      await getPrisma().user.delete({ where: { id: viewer.id } });
    }
    return noStoreJson({ success: true });
  } catch (error) {
    console.error("Account deletion failed", error);
    return noStoreJson({ error: "Hesap ve dosyalar tamamen silinemedi. İşlem durduruldu." }, { status: 500 });
  }
}
