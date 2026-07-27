import "server-only";

// Prisma surfaces failure reasons through a stable `code`; matching the human
// message ("Unique constraint failed...") breaks on client upgrades and is not
// locale-safe. P2002 = unique constraint violation.
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}
