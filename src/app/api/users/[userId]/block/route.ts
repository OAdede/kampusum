import { noStoreJson, rateLimitedJson } from "@/lib/api";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { entityIdSchema } from "@/lib/validators";
import { requireCampusViewer } from "@/lib/viewer";

async function changeBlock(userIdValue: string, blocked: boolean) {
  const viewer = await requireCampusViewer();
  if (!viewer) return noStoreJson({ error: "Aktif bir kampüs hesabı gerekli." }, { status: 403 });
  const userId = entityIdSchema.safeParse(userIdValue);
  if (!userId.success) return noStoreJson({ error: userId.error.issues[0]?.message }, { status: 400 });
  if (userId.data === viewer.id) return noStoreJson({ error: "Kendini engelleyemezsin." }, { status: 400 });
  const rateLimit = await checkRateLimit(`${viewer.id}:users:block`, 20, 60_000);
  if (!rateLimit.allowed) return rateLimitedJson(rateLimit.retryAfter);
  if (!hasDatabaseConfig() || viewer.id === "demo-student") return noStoreJson({ success: true, demo: true, blocked });

  try {
    const target = await getPrisma().user.findFirst({
      where: { id: userId.data, universityId: viewer.university.id, accountStatus: "ACTIVE" },
      select: { id: true },
    });
    if (!target) return noStoreJson({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    if (blocked) {
      await getPrisma().userBlock.upsert({
        where: { blockerId_blockedId: { blockerId: viewer.id, blockedId: userId.data } },
        create: { blockerId: viewer.id, blockedId: userId.data },
        update: {},
      });
    } else {
      await getPrisma().userBlock.deleteMany({ where: { blockerId: viewer.id, blockedId: userId.data } });
    }
    return noStoreJson({ success: true, blocked });
  } catch (error) {
    console.error("User block mutation failed", error);
    return noStoreJson({ error: "Engelleme tercihi güncellenemedi." }, { status: 500 });
  }
}

export async function PUT(_request: Request, { params }: { params: Promise<{ userId: string }> }) {
  return changeBlock((await params).userId, true);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ userId: string }> }) {
  return changeBlock((await params).userId, false);
}
