import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

function resultRedirect(request: Request, status: string) {
  const url = new URL("/akademik-e-posta", request.url);
  url.searchParams.set("durum", status);
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token")?.trim();
  if (!token || token.length !== 64 || !/^[a-f0-9]+$/i.test(token)) return resultRedirect(request, "gecersiz");
  if (!hasDatabaseConfig()) return resultRedirect(request, "kullanilamiyor");

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const prisma = getPrisma();
  const verification = await prisma.academicEmailVerification.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      email: true,
      expiresAt: true,
      user: { select: { campusMembershipStatus: true } },
    },
  });

  if (!verification) return resultRedirect(request, "gecersiz");
  if (verification.expiresAt <= new Date()) {
    await prisma.academicEmailVerification.deleteMany({ where: { id: verification.id } });
    return resultRedirect(request, "suresi-doldu");
  }

  try {
    const verified = await prisma.$transaction(async (transaction) => {
      const claimed = await transaction.academicEmailVerification.deleteMany({
        where: { id: verification.id, tokenHash, expiresAt: { gt: new Date() } },
      });
      if (claimed.count !== 1) return false;

      const verifiedAt = new Date();
      await transaction.user.update({
        where: { id: verification.userId },
        data: {
          academicEmail: verification.email,
          academicEmailVerifiedAt: verifiedAt,
          campusMembershipStatus:
            verification.user.campusMembershipStatus === "INSTITUTION_VERIFIED"
              ? "INSTITUTION_VERIFIED"
              : "ACADEMIC_EMAIL_VERIFIED",
        },
      });
      await transaction.userVerification.upsert({
        where: {
          userId_type_issuer: {
            userId: verification.userId,
            type: "ACADEMIC_EMAIL",
            issuer: "KAMPUSUM",
          },
        },
        create: {
          userId: verification.userId,
          type: "ACADEMIC_EMAIL",
          issuer: "KAMPUSUM",
          status: "VERIFIED",
          verifiedAt,
          metadata: { email: verification.email },
        },
        update: {
          status: "VERIFIED",
          verifiedAt,
          revokedAt: null,
          metadata: { email: verification.email },
        },
      });
      return true;
    });

    return resultRedirect(request, verified ? "basarili" : "gecersiz");
  } catch (error) {
    console.error("Academic email verification failed", error);
    return resultRedirect(request, "hata");
  }
}
