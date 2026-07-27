import { describe, expect, it } from "vitest";

import {
  campusRoleLabel,
  initials,
  postKind,
  postTone,
  relativeTime,
} from "@/lib/campus-format-core";

describe("campus format core", () => {
  describe("initials", () => {
    it("takes the first letter of the first two words", () => {
      expect(initials("Elif Yılmaz")).toBe("EY");
      expect(initials("Ada")).toBe("A");
      expect(initials("Ada Lovelace Byron")).toBe("AL");
      expect(initials("")).toBe("");
    });

    it("collapses repeated whitespace (the copies used to disagree here)", () => {
      expect(initials("Ece  Akın")).toBe("EA");
      expect(initials("\tEce\nAkın ")).toBe("EA");
    });

    it("uppercases with Turkish casing rules", () => {
      expect(initials("ilke ışık")).toBe("İI");
    });
  });

  describe("campusRoleLabel", () => {
    it("marks self-declared roles as a claim", () => {
      expect(campusRoleLabel("STUDENT", 2027, "SELF_DECLARED")).toBe("2027 hedef mezuniyet beyanı");
      expect(campusRoleLabel("GRADUATE", 2020, "SELF_DECLARED")).toBe("2020 mezunu beyanı");
      expect(campusRoleLabel("STAFF", null, "SELF_DECLARED")).toBe("Akademik / idari personel beyanı");
      expect(campusRoleLabel("STUDENT", null, "SELF_DECLARED")).toBe("Öğrenci beyanı");
    });

    it("drops the claim suffix once membership is verified", () => {
      expect(campusRoleLabel("STUDENT", 2027, "ACADEMIC_EMAIL_VERIFIED")).toBe("2027 hedef mezuniyet");
      expect(campusRoleLabel("GRADUATE", null, "INSTITUTION_VERIFIED")).toBe("Mezun");
    });
  });

  describe("relativeTime", () => {
    const now = new Date("2026-07-27T12:00:00.000Z");

    it("describes recent moments in Turkish", () => {
      expect(relativeTime(new Date("2026-07-27T11:59:40.000Z"), now)).toBe("Şimdi");
      expect(relativeTime(new Date("2026-07-27T11:30:00.000Z"), now)).toBe("30 dk önce");
      expect(relativeTime(new Date("2026-07-27T09:00:00.000Z"), now)).toBe("3 sa önce");
      expect(relativeTime(new Date("2026-07-25T12:00:00.000Z"), now)).toBe("2 gün önce");
    });

    it("never reports a negative age for clock skew", () => {
      expect(relativeTime(new Date("2026-07-27T12:05:00.000Z"), now)).toBe("Şimdi");
    });
  });

  describe("post presentation", () => {
    it("maps known post types and falls back for the rest", () => {
      expect(postKind("QUESTION")).toBe("Soru");
      expect(postKind("RESOURCE")).toBe("Kaynak");
      expect(postKind("ANNOUNCEMENT")).toBe("Duyuru");
      expect(postKind("UPDATE")).toBeUndefined();
      expect(postTone("QUESTION")).toBe("saffron");
      expect(postTone("UPDATE")).toBe("violet");
    });
  });
});
