import "server-only";

import type { CampusModeratorViewer } from "@/lib/access-control";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

export interface ManagementUniversityOption {
  id: string;
  name: string;
  location: string | null;
}

export interface ManagementScope {
  universityId: string | null;
  label: string;
  isPlatformWide: boolean;
  universities: ManagementUniversityOption[];
}

export async function resolveManagementScope(
  viewer: CampusModeratorViewer,
  requestedUniversityId: string | null,
): Promise<ManagementScope> {
  const ownUniversity: ManagementUniversityOption = {
    id: viewer.university.id,
    name: viewer.university.name,
    location: viewer.university.location ?? null,
  };

  // A suspended administrator falls back to their own campus scope instead of
  // the platform-wide selector (defence in depth behind requireCampusModeratorViewer).
  if (
    viewer.systemRole !== "ADMIN" ||
    viewer.accountStatus !== "ACTIVE" ||
    viewer.id === "demo-student" ||
    !hasDatabaseConfig()
  ) {
    return {
      universityId: viewer.university.id,
      label: viewer.university.name,
      isPlatformWide: false,
      universities: [ownUniversity],
    };
  }

  const universities = await getPrisma().university.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, location: true },
  });
  const selected = requestedUniversityId
    ? universities.find((university) => university.id === requestedUniversityId) ?? null
    : null;

  return {
    universityId: selected?.id ?? null,
    label: selected?.name ?? "Tüm Kampüsler",
    isPlatformWide: !selected,
    universities,
  };
}
