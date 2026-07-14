export function isCampusFileKeyAllowed(universitySlug: string, segments: readonly string[]): boolean {
  return (
    segments.length >= 3 &&
    segments[0] === universitySlug &&
    segments.every((segment) => Boolean(segment) && segment !== "." && segment !== "..")
  );
}
