import { describe, expect, it } from "vitest";

import {
  contentScopeMatches,
  evidenceAuthorScopeWhere,
  resolveEvidenceSubject,
} from "@/lib/moderation-core";

describe("moderation core", () => {
  describe("contentScopeMatches", () => {
    it("matches LOCAL content only within the report's university", () => {
      expect(contentScopeMatches({ scope: "LOCAL", universityId: "u1" }, "u1", false)).toBe(true);
      expect(contentScopeMatches({ scope: "LOCAL", universityId: "u2" }, "u1", false)).toBe(false);
      expect(contentScopeMatches({ scope: "LOCAL", universityId: "u1" }, "u1", true)).toBe(true);
    });

    it("exposes GLOBAL content to admins only", () => {
      expect(contentScopeMatches({ scope: "GLOBAL", universityId: null }, "u1", true)).toBe(true);
      expect(contentScopeMatches({ scope: "GLOBAL", universityId: null }, "u1", false)).toBe(false);
      // A GLOBAL row carrying a stray universityId is never a match.
      expect(contentScopeMatches({ scope: "GLOBAL", universityId: "u1" }, "u1", true)).toBe(false);
    });
  });

  describe("evidenceAuthorScopeWhere", () => {
    it("pins a non-admin moderator to the report's own university", () => {
      // Regression: the evidence fallback used findUnique with no tenant filter,
      // so a moderator resolving a report whose live subject row was gone could
      // load — and then suspend — a student belonging to another campus.
      expect(evidenceAuthorScopeWhere("campus-1", false)).toEqual({ universityId: "campus-1" });
    });

    it("lets a platform admin resolve authors across campuses", () => {
      expect(evidenceAuthorScopeWhere("campus-1", true)).toEqual({});
    });
  });

  describe("resolveEvidenceSubject", () => {
    it("returns null when there is no usable snapshot object", () => {
      expect(resolveEvidenceSubject("POST", null, null)).toBeNull();
      expect(resolveEvidenceSubject("POST", "string", null)).toBeNull();
      expect(resolveEvidenceSubject("POST", ["array"], null)).toBeNull();
    });

    it("prefers snapshot fields, then a type label and a generic preview", () => {
      expect(resolveEvidenceSubject("EVENT", { title: "Konser", description: "Açıklama" }, null)).toEqual({
        label: "Konser",
        preview: "Açıklama",
        owner: undefined,
      });
      expect(resolveEvidenceSubject("MESSAGE", {}, { id: "u1", name: "Ada", role: "STUDENT" })).toEqual({
        label: "Özel mesaj",
        preview: "Kanıt anlık görüntüsü kaydedildi.",
        owner: { id: "u1", name: "Ada", role: "STUDENT" },
      });
    });
  });

  describe("evidenceAuthorScopeWhere", () => {
    // Regression guard: the evidence fallback used to resolve the snapshot
    // author with an unscoped findUnique. A report whose live subject row is
    // gone (GLOBAL content, or an account that moved campus) then handed a
    // moderator of campus A an owner belonging to campus B, and the only
    // remaining gate before SUSPEND was role-based — so the moderator could
    // suspend a student outside their own university.
    it("pins a non-admin moderator to the report's university", () => {
      expect(evidenceAuthorScopeWhere("campus-1", false)).toEqual({ universityId: "campus-1" });
    });

    it("never returns an empty predicate for a non-admin", () => {
      const where = evidenceAuthorScopeWhere("campus-1", false);
      expect(Object.keys(where)).toHaveLength(1);
      expect(where.universityId).toBe("campus-1");
    });

    it("lets a platform admin resolve authors across campuses", () => {
      expect(evidenceAuthorScopeWhere("campus-1", true)).toEqual({});
    });
  });
});
