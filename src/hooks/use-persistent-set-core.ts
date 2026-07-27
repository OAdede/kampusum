// Pure, environment-free helpers for the persistent-set hook so the
// serialization/parsing rules can be unit tested without a DOM or storage.

export function serializeIdSet(ids: Iterable<string>): string {
  return JSON.stringify([...new Set(ids)]);
}

export function parseIdSet(serialized: string | null | undefined): Set<string> {
  if (!serialized) return new Set<string>();
  try {
    const parsed: unknown = JSON.parse(serialized);
    if (!Array.isArray(parsed)) return new Set<string>();
    return new Set(parsed.filter((value): value is string => typeof value === "string"));
  } catch {
    return new Set<string>();
  }
}

export function toggleIdInSet(ids: Iterable<string>, id: string): string[] {
  const next = new Set(ids);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return [...next];
}

export function applyServerSetDelta(
  currentIds: Iterable<string>,
  previousServerIds: Iterable<string>,
  nextServerIds: Iterable<string>,
): string[] {
  const current = new Set(currentIds);
  const previousServer = new Set(previousServerIds);
  const nextServer = new Set(nextServerIds);

  for (const id of previousServer) {
    if (!nextServer.has(id)) current.delete(id);
  }
  for (const id of nextServer) {
    if (!previousServer.has(id)) current.add(id);
  }
  return [...current];
}
