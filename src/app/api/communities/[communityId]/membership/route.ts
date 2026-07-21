import { noStoreJson, rateLimitedJson, rejectUntrustedMutation } from "@/lib/api";
import { updateDemoState } from "@/lib/demo-store";
import { communities } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function changeMembership(communityIdValue: string, joined: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Kampüs profilini tamamlaman gerekli." }, { status: 403 });
  const communityId = entityIdSchema.safeParse(communityIdValue);
  if (!communityId.success) return noStoreJson({ error: communityId.error.issues[0]?.message }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:communities:membership`, 30, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);

  try {
    if (hasDatabaseConfig() && viewer.id !== "demo-student") {
      const community = await getPrisma().community.findFirst({
        where: { id: communityId.data, universityId: viewer.university.id, status: "ACTIVE" },
        select: { id: true },
      });
      if (!community) return noStoreJson({ error: "Topluluk bulunamadı." }, { status: 404 });
      await getPrisma().$transaction(async (tx) => {
        const existing = await tx.communityMember.findUnique({
          where: { userId_communityId: { userId: viewer.id, communityId: communityId.data } },
        });
        if (joined && !existing) {
          await tx.communityMember.create({ data: { userId: viewer.id, communityId: communityId.data } });
          await tx.community.update({ where: { id: communityId.data }, data: { memberCount: { increment: 1 } } });
        } else if (!joined && existing) {
          await tx.communityMember.delete({
            where: { userId_communityId: { userId: viewer.id, communityId: communityId.data } },
          });
          await tx.community.updateMany({ where: { id: communityId.data, memberCount: { gt: 0 } }, data: { memberCount: { decrement: 1 } } });
        }
      });
    } else {
      if (!communities.some((item) => item.id === communityId.data)) {
        return noStoreJson({ error: "Topluluk bulunamadı." }, { status: 404 });
      }
      await updateDemoState((state) => {
        const ids = new Set(state.communityIds);
        if (joined) ids.add(communityId.data);
        else ids.delete(communityId.data);
        state.communityIds = [...ids];
      });
    }
    return noStoreJson({ success: true, joined });
  } catch (error) {
    console.error("Community membership mutation failed", error);
    return noStoreJson({ error: "Topluluk üyeliği güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ communityId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeMembership((await params).communityId, true);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ communityId: string }> }) {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return untrusted;
  return changeMembership((await params).communityId, false);
}
