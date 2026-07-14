export const CONNECTION_RETRY_MS = 7 * 24 * 60 * 60 * 1000;

export function connectionPairKey(firstUserId: string, secondUserId: string): string {
  return [firstUserId, secondUserId].sort((left, right) => left.localeCompare(right)).join(":");
}

export function canRetryDeclinedConnection(updatedAt: Date, now = new Date()): boolean {
  return now.getTime() - updatedAt.getTime() >= CONNECTION_RETRY_MS;
}

export function messagePreview(body: string, deleted = false): string {
  if (deleted) return "Mesaj silindi";
  const normalized = body.replace(/\s+/g, " ").trim();
  return normalized.length > 80 ? `${normalized.slice(0, 77)}…` : normalized;
}
