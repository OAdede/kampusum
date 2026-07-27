import { describe, expect, it } from "vitest";

import { visibleContentScopeWhere } from "@/lib/content-scope";

describe("visibleContentScopeWhere", () => {
  it("admits the viewer's own LOCAL content and platform-wide GLOBAL content only", () => {
    expect(visibleContentScopeWhere("campus-1")).toEqual({
      OR: [
        { scope: "LOCAL", universityId: "campus-1" },
        { scope: "GLOBAL", universityId: null },
      ],
    });
  });

  it("never leaves a branch that could match another campus", () => {
    const { OR } = visibleContentScopeWhere("campus-1");
    // Each branch must pin either the viewer's campus (LOCAL) or the null
    // campus that GLOBAL editorial rows carry. A branch without a universityId
    // predicate would expose every campus's content.
    for (const branch of OR) {
      expect(Object.hasOwn(branch, "universityId")).toBe(true);
    }
    expect(OR.some((branch) => branch.scope === "LOCAL" && branch.universityId === null)).toBe(false);
    expect(OR.some((branch) => branch.scope === "GLOBAL" && branch.universityId !== null)).toBe(false);
  });
});
