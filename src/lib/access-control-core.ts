export type SystemRole = "STUDENT" | "MODERATOR" | "ADMIN";

export function hasModeratorAccess(role: SystemRole): role is "MODERATOR" | "ADMIN" {
  return role === "MODERATOR" || role === "ADMIN";
}

export function hasAdminAccess(role: SystemRole): role is "ADMIN" {
  return role === "ADMIN";
}

export function isTrustedMutationRequest(request: Pick<Request, "headers" | "method" | "url">): boolean {
  const method = request.method.toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return true;

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) return false;

  const origin = request.headers.get("origin");
  if (!origin) return process.env.NODE_ENV !== "production";

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}
