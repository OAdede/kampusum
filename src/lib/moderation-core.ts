// Pure, database-free helpers for building the moderation queue so the
// authorization/scope and evidence-fallback rules can be unit tested.

export type ModerationSubjectRole = "STUDENT" | "MODERATOR" | "ADMIN";

export interface ModerationSubjectOwner {
  id: string;
  name: string | null;
  role: ModerationSubjectRole;
}

export interface ResolvedModerationSubject {
  label: string;
  preview: string;
  owner?: ModerationSubjectOwner;
}

// Mirrors the original per-subject `contentScopeWhere`: LOCAL content must
// belong to the report's university; GLOBAL content is only visible to admins.
export function contentScopeMatches(
  entity: { universityId: string | null; scope: "LOCAL" | "GLOBAL" },
  reportUniversityId: string,
  isAdmin: boolean,
): boolean {
  if (entity.scope === "GLOBAL") return isAdmin && entity.universityId === null;
  return entity.universityId === reportUniversityId;
}

// An evidence snapshot outlives the content it describes, and its `authorId` is
// captured without a tenant check (GLOBAL content, and accounts that changed
// campus, both point outside the report's university). When the live subject row
// is gone and a moderator falls back to the snapshot author, that author must be
// re-scoped exactly like the live lookups: only an ADMIN may act across campuses.
export function evidenceAuthorScopeWhere(
  reportUniversityId: string,
  isAdmin: boolean,
): { universityId?: string } {
  return isAdmin ? {} : { universityId: reportUniversityId };
}

const EVIDENCE_LABELS: Record<string, string> = {
  POST: "Gönderi",
  REPLY: "Yanıt",
  RESOURCE: "Kaynak",
  EVENT: "Etkinlik",
  COMMUNITY: "Topluluk",
  MESSAGE: "Özel mesaj",
  USER: "Profil",
};

// Fallback used when the live subject row is gone but its immutable evidence
// snapshot survives. Returns null when there is no usable snapshot object.
export function resolveEvidenceSubject(
  subjectType: string,
  snapshot: unknown,
  author: ModerationSubjectOwner | null,
): ResolvedModerationSubject | null {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return null;
  const record = snapshot as Record<string, unknown>;
  const stringField = (...keys: string[]) =>
    keys.map((key) => record[key]).find((value): value is string => typeof value === "string" && value.length > 0) || "";
  return {
    label: stringField("title", "name") || EVIDENCE_LABELS[subjectType] || "İçerik",
    preview: stringField("content", "body", "description", "bio", "headline") || "Kanıt anlık görüntüsü kaydedildi.",
    owner: author || undefined,
  };
}
