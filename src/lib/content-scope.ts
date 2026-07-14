export function visibleContentScopeWhere(universityId: string) {
  return {
    OR: [
      { scope: "LOCAL" as const, universityId },
      { scope: "GLOBAL" as const, universityId: null },
    ],
  };
}
