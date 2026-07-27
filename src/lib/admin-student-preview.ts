import "server-only";

import { cookies } from "next/headers";
import type { Viewer } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { entityIdSchema } from "@/lib/validators";

export const ADMIN_STUDENT_PREVIEW_COOKIE = "kampusum_admin_student_preview";
export const ADMIN_STUDENT_PREVIEW_MAX_AGE = 30 * 60;

export interface AdminPreviewUniversityOption {
  id: string;
  name: string;
  location: string | null;
}

function createPreviewViewer(
  actor: Viewer,
  university: AdminPreviewUniversityOption & { slug: string },
): Viewer {
  return {
    id: `admin-preview:${actor.id}:${university.id}`,
    name: "Önizleme öğrencisi",
    email: "",
    academicEmail: "",
    academicEmailVerifiedAt: null,
    image: null,
    initials: "Ö",
    headline: "Salt okunur öğrenci deneyimi",
    faculty: "",
    department: "",
    graduationYear: null,
    year: "Mezuniyet yılı eklenmedi",
    bio: "",
    portfolioUrl: "",
    skills: [],
    campusRole: "STUDENT",
    campusMembershipStatus: "SELF_DECLARED",
    systemRole: "STUDENT",
    accountStatus: "ACTIVE",
    suspensionReason: null,
    onboardingCompleted: true,
    linkedInConnected: false,
    isDemoStudent: false,
    adminPreview: {
      actorId: actor.id,
      actorName: actor.name,
    },
    university,
  };
}

export async function resolveAdminStudentPreview(actor: Viewer): Promise<Viewer | null> {
  if (
    actor.systemRole !== "ADMIN" ||
    actor.accountStatus !== "ACTIVE" ||
    !hasDatabaseConfig()
  ) {
    return null;
  }

  const rawUniversityId = (await cookies()).get(ADMIN_STUDENT_PREVIEW_COOKIE)?.value;
  const parsedUniversityId = entityIdSchema.safeParse(rawUniversityId);
  if (!parsedUniversityId.success) return null;
  const universityId = parsedUniversityId.data;

  const university = await getPrisma().university.findFirst({
    where: { id: universityId, isActive: true },
    select: { id: true, name: true, slug: true, location: true },
  });
  return university ? createPreviewViewer(actor, university) : null;
}

export async function getAdminPreviewUniversityOptions(
  actor: Viewer,
): Promise<AdminPreviewUniversityOption[]> {
  if (
    actor.systemRole !== "ADMIN" ||
    actor.accountStatus !== "ACTIVE" ||
    !hasDatabaseConfig()
  ) {
    return [];
  }

  return getPrisma().university.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, location: true },
  });
}
