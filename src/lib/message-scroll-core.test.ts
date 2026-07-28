import { describe, expect, it } from "vitest";

import { isNearScrollBottom } from "@/lib/message-scroll-core";

describe("isNearScrollBottom", () => {
  it("keeps automatic scrolling active near the latest message", () => {
    expect(isNearScrollBottom({
      scrollTop: 1_410,
      scrollHeight: 2_000,
      clientHeight: 500,
    })).toBe(true);
  });

  it("does not pull a reader away from older messages", () => {
    expect(isNearScrollBottom({
      scrollTop: 600,
      scrollHeight: 2_000,
      clientHeight: 500,
    })).toBe(false);
  });
});
