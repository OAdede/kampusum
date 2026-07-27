// Pure presentation helpers shared by every campus surface (student feed,
// dashboard, people directory, private messages, admin campus preview). These
// used to be copy-pasted per module and had silently drifted: `initials` split
// on a single space in three files and on any whitespace in two, and the admin
// preview dropped the "beyanı" suffix so administrators saw a stronger trust
// label than students did for the same author.

import type { FeedPost } from "@/lib/mock-data";

export type CampusRole = "STUDENT" | "GRADUATE" | "STAFF";
export type CampusMembershipStatus =
  | "SELF_DECLARED"
  | "ACADEMIC_EMAIL_VERIFIED"
  | "INSTITUTION_VERIFIED";

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

export function relativeTime(date: Date, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60_000));
  if (minutes < 1) return "Şimdi";
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} sa önce`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} gün önce`;
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(date);
}

export function postKind(type: string): FeedPost["kind"] {
  if (type === "QUESTION") return "Soru";
  if (type === "RESOURCE") return "Kaynak";
  if (type === "ANNOUNCEMENT") return "Duyuru";
  return undefined;
}

export function postTone(type: string): FeedPost["tone"] {
  if (type === "QUESTION") return "saffron";
  if (type === "RESOURCE") return "mint";
  if (type === "ANNOUNCEMENT") return "blue";
  return "violet";
}

// A campus role is user-declared until a verification upgrades it, so the label
// must keep saying "beyanı" while the membership status is SELF_DECLARED.
export function campusRoleLabel(
  campusRole: CampusRole,
  graduationYear: number | null,
  membershipStatus: CampusMembershipStatus,
): string {
  const label = campusRole === "STAFF"
    ? "Akademik / idari personel"
    : !graduationYear
      ? campusRole === "GRADUATE" ? "Mezun" : "Öğrenci"
      : campusRole === "GRADUATE"
        ? `${graduationYear} mezunu`
        : `${graduationYear} hedef mezuniyet`;
  return membershipStatus === "SELF_DECLARED" ? `${label} beyanı` : label;
}
