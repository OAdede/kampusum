import "server-only";

import { auth, isDemoModeEnabled, isLinkedInConfigured } from "@/auth";
import { getDemoState } from "@/lib/demo-store";
import type { Viewer } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

export type OnboardedViewer = Viewer & {
  onboardingCompleted: true;
  university: NonNullable<Viewer["university"]>;
};

export type CampusViewer = OnboardedViewer;

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

export async function getCurrentViewer(): Promise<Viewer | null> {
  if (isLinkedInConfigured()) {
    const session = await auth();

    if (session?.user?.id) {
      const name = session.user.name || "Kampüsüm kullanıcısı";
      const storedUser = hasDatabaseConfig()
        ? await getPrisma().user.findUnique({
            where: { id: session.user.id },
            select: {
              headline: true,
              academicEmail: true,
              academicEmailVerifiedAt: true,
              faculty: true,
              department: true,
              graduationYear: true,
              bio: true,
              portfolioUrl: true,
              skills: true,
              campusRole: true,
              campusMembershipStatus: true,
              role: true,
              accountStatus: true,
              suspensionReason: true,
              onboardingCompletedAt: true,
              university: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  location: true,
                },
              },
            },
          })
        : null;
      return {
        id: session.user.id,
        name,
        email: session.user.email || "",
        academicEmail: storedUser?.academicEmail || "",
        academicEmailVerifiedAt: storedUser?.academicEmailVerifiedAt?.toISOString() || null,
        image: session.user.image,
        initials: initials(name) || "KÖ",
        headline: storedUser?.headline || "",
        faculty: storedUser?.faculty || "",
        department: storedUser?.department || "",
        graduationYear: storedUser?.graduationYear || null,
        year: storedUser?.graduationYear
          ? `${storedUser.graduationYear} hedef mezuniyet`
          : "Mezuniyet yılı eklenmedi",
        bio: storedUser?.bio || "",
        portfolioUrl: storedUser?.portfolioUrl || "",
        skills: storedUser?.skills || [],
        campusRole: storedUser?.campusRole || "STUDENT",
        campusMembershipStatus: storedUser?.campusMembershipStatus || "SELF_DECLARED",
        systemRole: storedUser?.role || "STUDENT",
        accountStatus: storedUser?.accountStatus || "ACTIVE",
        suspensionReason: storedUser?.suspensionReason || null,
        onboardingCompleted: Boolean(storedUser?.onboardingCompletedAt && storedUser.university),
        linkedInConnected: true,
        university: storedUser?.university || null,
      };
    }
  }

  return isDemoModeEnabled() ? (await getDemoState()).profile : null;
}

export async function requireApiViewer(): Promise<Viewer | null> {
  return getCurrentViewer();
}

export async function requireCampusViewer(): Promise<CampusViewer | null> {
  const viewer = await requireOnboardedViewer();
  if (!viewer || viewer.accountStatus !== "ACTIVE") return null;
  return viewer;
}

export async function requireOnboardedViewer(): Promise<OnboardedViewer | null> {
  const viewer = await getCurrentViewer();
  if (!viewer?.onboardingCompleted || !viewer.university) return null;
  return viewer as OnboardedViewer;
}
