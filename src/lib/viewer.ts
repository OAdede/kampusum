import "server-only";

import { cache } from "react";
import { auth, isDemoModeEnabled, isLinkedInConfigured } from "@/auth";
import { resolveAdminStudentPreview } from "@/lib/admin-student-preview";
import { getDemoState } from "@/lib/demo-store";
import { getE2ETestUserId } from "@/lib/e2e-test-auth";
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

type ViewerIdentity = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

async function loadDatabaseViewer(
  userId: string,
  identity: ViewerIdentity,
  requireStoredUser: boolean,
): Promise<Viewer | null> {
  const storedUser = hasDatabaseConfig()
    ? await getPrisma().user.findUnique({
        where: { id: userId },
        select: {
          name: true,
          email: true,
          image: true,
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
  if (requireStoredUser && !storedUser) return null;

  const name = identity.name || storedUser?.name || "Kampüsüm kullanıcısı";
  return {
    id: userId,
    name,
    email: identity.email || storedUser?.email || "",
    academicEmail: storedUser?.academicEmail || "",
    academicEmailVerifiedAt: storedUser?.academicEmailVerifiedAt?.toISOString() || null,
    image: identity.image ?? storedUser?.image ?? null,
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

async function loadCurrentViewer(): Promise<Viewer | null> {
  const e2eUserId = await getE2ETestUserId();
  if (e2eUserId) return loadDatabaseViewer(e2eUserId, {}, true);

  if (isLinkedInConfigured()) {
    const session = await auth();
    if (session?.user?.id) {
      return loadDatabaseViewer(
        session.user.id,
        session.user,
        hasDatabaseConfig(),
      );
    }
  }

  return isDemoModeEnabled() ? (await getDemoState()).profile : null;
}

export const getCurrentViewer = cache(loadCurrentViewer);

async function loadCampusExperienceViewer(): Promise<Viewer | null> {
  const actor = await getCurrentViewer();
  if (!actor) return null;
  return (await resolveAdminStudentPreview(actor)) ?? actor;
}

export const getCampusExperienceViewer = cache(loadCampusExperienceViewer);

export async function requireApiViewer(): Promise<Viewer | null> {
  const viewer = await getCurrentViewer();
  if (!viewer || viewer.accountStatus !== "ACTIVE") return null;
  return viewer;
}

export async function requireCampusViewer(): Promise<CampusViewer | null> {
  const viewer = await requireOnboardedViewer();
  if (!viewer || viewer.accountStatus !== "ACTIVE" || viewer.systemRole === "ADMIN") return null;
  return viewer;
}

export async function requireCampusExperienceViewer(): Promise<CampusViewer | null> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.onboardingCompleted || !viewer.university || viewer.accountStatus !== "ACTIVE") {
    return null;
  }
  return viewer as CampusViewer;
}

export async function requireOnboardedViewer(): Promise<OnboardedViewer | null> {
  const viewer = await getCurrentViewer();
  if (!viewer?.onboardingCompleted || !viewer.university) return null;
  return viewer as OnboardedViewer;
}
