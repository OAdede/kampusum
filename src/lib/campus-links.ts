import "server-only";

import { officialLinksForUniversity } from "@/data/university-links";
import {
  campusLinkPriority,
  toCampusLinkItem,
  type CampusLinkItem,
  type CampusLinksData,
} from "@/lib/campus-links-core";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { requireCampusExperienceViewer } from "@/lib/viewer";

const MAX_VISIBLE_CAMPUS_LINKS = 12;

function sortCampusLinks(links: CampusLinkItem[]): CampusLinkItem[] {
  return links.sort((left, right) => {
    const priorityDifference = campusLinkPriority[left.kind] - campusLinkPriority[right.kind];
    return priorityDifference || left.title.localeCompare(right.title, "tr-TR");
  });
}

export async function getCurrentCampusLinks(): Promise<CampusLinksData> {
  const viewer = await requireCampusExperienceViewer();

  if (!viewer) {
    return { universityName: "Kampüsün", links: [] };
  }

  if (viewer.id === "demo-student" || !hasDatabaseConfig()) {
    const verifiedAt = new Date();
    const demoLinks = officialLinksForUniversity(null)
      .map((link, index) =>
        toCampusLinkItem({
          id: `demo-campus-link-${index + 1}`,
          ...link,
          sourceVerifiedAt: verifiedAt,
        }),
      )
      .filter((link): link is CampusLinkItem => Boolean(link));

    return {
      universityName: viewer.university.name,
      links: sortCampusLinks(demoLinks).slice(0, MAX_VISIBLE_CAMPUS_LINKS),
    };
  }

  const university = await getPrisma().university.findFirst({
    where: {
      id: viewer.university.id,
      isActive: true,
    },
    select: {
      name: true,
      links: {
        where: { disabledAt: null },
        orderBy: [{ type: "asc" }, { title: "asc" }],
        take: 24,
        select: {
          id: true,
          type: true,
          title: true,
          url: true,
          sourceName: true,
          sourceVerifiedAt: true,
        },
      },
    },
  });

  if (!university) {
    return { universityName: viewer.university.name, links: [] };
  }

  const links = university.links
    .map(toCampusLinkItem)
    .filter((link): link is CampusLinkItem => Boolean(link));

  return {
    universityName: university.name,
    links: sortCampusLinks(links).slice(0, MAX_VISIBLE_CAMPUS_LINKS),
  };
}
