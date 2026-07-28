import { describe, expect, it } from "vitest";

import { removePostsByAuthor } from "@/lib/feed-state";

describe("removePostsByAuthor", () => {
  it("removes every loaded post from the blocked author", () => {
    const posts = [
      { id: "post-1", authorId: "student-1" },
      { id: "post-2", authorId: "student-2" },
      { id: "post-3", authorId: "student-1" },
    ];

    expect(removePostsByAuthor(posts, "student-1")).toEqual([
      { id: "post-2", authorId: "student-2" },
    ]);
  });

  it("preserves editorial posts without an author id", () => {
    const posts = [{ id: "editorial" }, { id: "student", authorId: "student-1" }];
    expect(removePostsByAuthor(posts, "student-1")).toEqual([{ id: "editorial" }]);
  });
});
