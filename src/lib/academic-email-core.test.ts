import { describe, expect, it } from "vitest";

import { isTurkishAcademicEmail, normalizeAcademicEmail } from "@/lib/academic-email-core";

describe("academic email rules", () => {
  it("accepts Turkish university and student subdomains", () => {
    expect(isTurkishAcademicEmail("ogrenci@sdu.edu.tr")).toBe(true);
    expect(isTurkishAcademicEmail("name.surname@ogr.itu.edu.tr")).toBe(true);
  });

  it("rejects non-academic and lookalike domains", () => {
    expect(isTurkishAcademicEmail("student@gmail.com")).toBe(false);
    expect(isTurkishAcademicEmail("student@edu.tr")).toBe(false);
    expect(isTurkishAcademicEmail("student@sdu.edu.tr.example.com")).toBe(false);
    expect(isTurkishAcademicEmail("student@-sdu.edu.tr")).toBe(false);
  });

  it("normalizes whitespace and casing", () => {
    expect(normalizeAcademicEmail("  Ogrenci@SDU.EDU.TR ")).toBe("ogrenci@sdu.edu.tr");
  });
});
