import { describe, expect, it } from "vitest";

import {
  applyServerSetDelta,
  parseIdSet,
  serializeIdSet,
  toggleIdInSet,
} from "@/hooks/use-persistent-set-core";

describe("persistent set core", () => {
  it("serializes to a de-duplicated JSON array", () => {
    expect(serializeIdSet(["a", "b", "a"])).toBe(JSON.stringify(["a", "b"]));
    expect(serializeIdSet([])).toBe("[]");
  });

  it("parses valid payloads and treats missing/invalid input as empty", () => {
    expect([...parseIdSet(JSON.stringify(["a", "b"]))]).toEqual(["a", "b"]);
    expect(parseIdSet(null).size).toBe(0);
    expect(parseIdSet("").size).toBe(0);
    expect(parseIdSet("not json").size).toBe(0);
    expect(parseIdSet(JSON.stringify({ a: 1 })).size).toBe(0);
    // Non-string entries are dropped rather than trusted.
    expect([...parseIdSet(JSON.stringify(["a", 2, null, "b"]))]).toEqual(["a", "b"]);
  });

  it("round-trips server-provided ids without mutation", () => {
    const serialized = serializeIdSet(["p1", "p2"]);
    expect(serializeIdSet(parseIdSet(serialized))).toBe(serialized);
  });

  it("toggles membership without duplicating existing ids", () => {
    expect(toggleIdInSet(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleIdInSet(["a", "b"], "b")).toEqual(["a"]);
    expect(toggleIdInSet([], "a")).toEqual(["a"]);
  });

  it("merges only the server delta and preserves optimistic choices", () => {
    expect(
      applyServerSetDelta(
        ["server-a", "optimistic-add"],
        ["server-a", "optimistic-remove"],
        ["server-a", "optimistic-remove", "new-page-id"],
      ),
    ).toEqual(["server-a", "optimistic-add", "new-page-id"]);
  });

  it("applies an actual server removal to the current set", () => {
    expect(
      applyServerSetDelta(
        ["server-a", "server-b", "optimistic-add"],
        ["server-a", "server-b"],
        ["server-b"],
      ),
    ).toEqual(["server-b", "optimistic-add"]);
  });
});
