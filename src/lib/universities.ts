import type { UniversityCatalogItem } from "@/data/universities";

function titleCaseTurkish(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/(^|[\s(/-])([a-zçğıöşü])/giu, (_match, prefix: string, letter: string) =>
      `${prefix}${letter.toLocaleUpperCase("tr-TR")}`,
    )
    .replace(/\bKktc\b/g, "KKTC")
    .replace(/\bAbd\b/g, "ABD");
}

export function universityDetails(item: UniversityCatalogItem): {
  externalId: number;
  name: string;
  location: string | null;
  slug: string;
} {
  const locationMatch = item.name.match(/\s+\(([^)]+)\)$/u);
  const rawName = locationMatch ? item.name.slice(0, locationMatch.index).trim() : item.name;
  const name = titleCaseTurkish(rawName);
  const location = locationMatch ? titleCaseTurkish(locationMatch[1]) : null;
  const slugBase = name
    .toLocaleLowerCase("tr-TR")
    .normalize("NFKD")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return {
    externalId: item.externalId,
    name,
    location,
    slug: `${slugBase || "universite"}-${item.externalId}`,
  };
}
