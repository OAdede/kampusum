import type { UniversityLinkType } from "@/generated/prisma/enums";

export type CampusLinkKind =
  | "OFFICIAL_WEBSITE"
  | "ACADEMIC_CALENDAR"
  | "DINING_HALL"
  | "STUDENT_AFFAIRS"
  | "LIBRARY"
  | "EVENTS"
  | "CAMPUS_MAP"
  | "UNIVERSITY_CATALOG"
  | "OTHER";

export interface CampusLinkItem {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  kind: CampusLinkKind;
  verified: boolean;
}

export interface CampusLinksData {
  universityName: string;
  links: CampusLinkItem[];
}

export interface CampusLinkRecord {
  id: string;
  type: UniversityLinkType;
  title: string;
  url: string;
  sourceName: string;
  sourceVerifiedAt: Date | null;
}

const diningKeywords = /yemek|yemekhane|yeme i[cç]me|men[uü]|dining|cafeteria|kafeterya/i;

export const campusLinkPriority: Readonly<Record<CampusLinkKind, number>> = {
  OFFICIAL_WEBSITE: 0,
  STUDENT_AFFAIRS: 1,
  ACADEMIC_CALENDAR: 2,
  DINING_HALL: 3,
  LIBRARY: 4,
  EVENTS: 5,
  CAMPUS_MAP: 6,
  UNIVERSITY_CATALOG: 7,
  OTHER: 8,
};

export function classifyCampusLink(
  type: UniversityLinkType,
  title: string,
  url: string,
): CampusLinkKind {
  if (diningKeywords.test(`${title} ${url}`)) return "DINING_HALL";

  switch (type) {
    case "WEBSITE":
      return "OFFICIAL_WEBSITE";
    case "STUDENT_AFFAIRS":
      return "STUDENT_AFFAIRS";
    case "ACADEMIC_CALENDAR":
      return "ACADEMIC_CALENDAR";
    case "LIBRARY":
      return "LIBRARY";
    case "EVENTS":
      return "EVENTS";
    case "MAP":
      return "CAMPUS_MAP";
    case "CATALOG":
      return "UNIVERSITY_CATALOG";
    case "OTHER":
      return "OTHER";
  }
}

export function toCampusLinkItem(record: CampusLinkRecord): CampusLinkItem | null {
  let safeUrl: URL;

  try {
    safeUrl = new URL(record.url.trim());
  } catch {
    return null;
  }

  if (safeUrl.protocol !== "https:") return null;

  return {
    id: record.id,
    title: record.title.trim(),
    url: safeUrl.toString(),
    sourceName: record.sourceName.trim() || "Resmî kaynak",
    kind: classifyCampusLink(record.type, record.title, safeUrl.toString()),
    verified: Boolean(record.sourceVerifiedAt),
  };
}
