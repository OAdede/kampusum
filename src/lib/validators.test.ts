import { describe, expect, it } from "vitest";
import { postInputSchema, profileInputSchema, resourceInputSchema } from "@/lib/validators";

const validResource = {
  title: "Yapay Zekâ final özeti",
  description: "Örnek sorular ve kısa notlar",
  courseCode: "bil-312",
  category: "NOTE" as const,
  url: "https://example.com/notlar",
  tags: ["final"],
};

describe("resourceInputSchema", () => {
  it("normalizes the course code", () => {
    const parsed = resourceInputSchema.parse(validResource);
    expect(parsed.courseCode).toBe("BIL-312");
  });

  it("requires either a file or a link", () => {
    const parsed = resourceInputSchema.safeParse({ ...validResource, url: "" });
    expect(parsed.success).toBe(false);
  });

  it("rejects short titles", () => {
    const parsed = resourceInputSchema.safeParse({ ...validResource, title: "AI" });
    expect(parsed.success).toBe(false);
  });

  it("rejects invalid URLs", () => {
    const parsed = resourceInputSchema.safeParse({ ...validResource, url: "not-a-url" });
    expect(parsed.success).toBe(false);
  });

  it("rejects non-http URL protocols", () => {
    const parsed = resourceInputSchema.safeParse({ ...validResource, url: "javascript:alert(1)" });
    expect(parsed.success).toBe(false);
  });

  it("rejects unknown fields", () => {
    const parsed = resourceInputSchema.safeParse({ ...validResource, ownerId: "someone-else" });
    expect(parsed.success).toBe(false);
  });
});

describe("mutation schemas", () => {
  it("limits post content", () => {
    expect(postInputSchema.safeParse({ content: "x" }).success).toBe(false);
    expect(postInputSchema.safeParse({ content: "Kampüs duyurusu" }).success).toBe(true);
  });

  it("validates profile portfolio protocols", () => {
    const parsed = profileInputSchema.safeParse({
      headline: "Yazılım öğrencisi",
      department: "Bilgisayar Mühendisliği",
      portfolioUrl: "file:///etc/passwd",
      bio: "Ürün geliştirmeyi ve paylaşmayı seviyorum.",
      skills: ["TypeScript"],
    });
    expect(parsed.success).toBe(false);
  });
});
