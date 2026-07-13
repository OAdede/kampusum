import "server-only";

import { auth, isDemoModeEnabled, isLinkedInConfigured } from "@/auth";
import { getDemoState } from "@/lib/demo-store";
import { demoViewer, type Viewer } from "@/lib/mock-data";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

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
      const name = session.user.name || "Kampüsüm öğrencisi";
      const storedUser = hasDatabaseConfig()
        ? await getPrisma().user.findUnique({
            where: { id: session.user.id },
            select: {
              headline: true,
              faculty: true,
              department: true,
              graduationYear: true,
              bio: true,
              portfolioUrl: true,
              skills: true,
            },
          })
        : null;
      return {
        ...demoViewer,
        id: session.user.id,
        name,
        email: session.user.email || demoViewer.email,
        image: session.user.image,
        initials: initials(name) || "SÖ",
        headline: storedUser?.headline || demoViewer.headline,
        faculty: storedUser?.faculty || demoViewer.faculty,
        department: storedUser?.department || demoViewer.department,
        year: storedUser?.graduationYear
          ? `${storedUser.graduationYear} mezunu`
          : demoViewer.year,
        bio: storedUser?.bio || demoViewer.bio,
        portfolioUrl: storedUser?.portfolioUrl || "",
        skills: storedUser?.skills.length ? storedUser.skills : demoViewer.skills,
      };
    }
  }

  return isDemoModeEnabled() ? (await getDemoState()).profile : null;
}

export async function requireApiViewer(): Promise<Viewer | null> {
  return getCurrentViewer();
}
