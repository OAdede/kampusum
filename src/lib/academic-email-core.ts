const domainLabelPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function normalizeAcademicEmail(email: string): string {
  return email.trim().toLocaleLowerCase("en-US");
}

export function isTurkishAcademicEmail(email: string): boolean {
  const normalized = normalizeAcademicEmail(email);
  const separator = normalized.lastIndexOf("@");
  if (separator <= 0 || separator === normalized.length - 1) return false;

  const domain = normalized.slice(separator + 1);
  const labels = domain.split(".");
  if (labels.length < 3 || labels.at(-2) !== "edu" || labels.at(-1) !== "tr") return false;

  return labels.every((label) => domainLabelPattern.test(label));
}
