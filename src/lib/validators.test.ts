import { describe, expect, it } from "vitest";
import {
  academicEmailRequestSchema,
  adminEventCandidateReviewSchema,
  connectionActionSchema,
  connectionRequestSchema,
  messageInputSchema,
  moderationInputSchema,
  notificationReadSchema,
  onboardingInputSchema,
  postInputSchema,
  profileInputSchema,
  reportInputSchema,
  resourceInputSchema,
} from "@/lib/validators";

const validResource = {
  title: "Yapay Zekâ final özeti",
  description: "Örnek sorular ve kısa notlar",
  courseCode: "bil-312",
  category: "NOTE" as const,
  url: "https://example.com/notlar",
  tags: ["final"],
  rightsConfirmed: true,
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

  it("allows a general link without a course code", () => {
    const parsed = resourceInputSchema.safeParse({ ...validResource, category: "LINK", courseCode: "" });
    expect(parsed.success).toBe(true);
  });

  it("requires a course code for course materials", () => {
    const parsed = resourceInputSchema.safeParse({ ...validResource, category: "SLIDE", courseCode: "" });
    expect(parsed.success).toBe(false);
  });
});

describe("mutation schemas", () => {
  it("accepts only normalized .edu.tr academic emails", () => {
    expect(academicEmailRequestSchema.parse({ email: "  Student@OGR.SDU.EDU.TR " }).email).toBe("student@ogr.sdu.edu.tr");
    expect(academicEmailRequestSchema.safeParse({ email: "student@gmail.com" }).success).toBe(false);
  });

  it("limits post content", () => {
    expect(postInputSchema.safeParse({ content: "x" }).success).toBe(false);
    expect(postInputSchema.safeParse({ content: "Kampüs duyurusu" }).success).toBe(true);
  });

  it("validates profile portfolio protocols", () => {
    const parsed = profileInputSchema.safeParse({
      headline: "Yazılım öğrencisi",
      faculty: "Mühendislik Fakültesi",
      department: "Bilgisayar Mühendisliği",
      graduationYear: 2028,
      campusRole: "STUDENT",
      portfolioUrl: "file:///etc/passwd",
      bio: "Ürün geliştirmeyi ve paylaşmayı seviyorum.",
      skills: ["TypeScript"],
    });
    expect(parsed.success).toBe(false);
  });

  it("requires explicit policy consent during onboarding", () => {
    const parsed = onboardingInputSchema.safeParse({
      universityExternalId: 123,
      campusRole: "STUDENT",
      faculty: "Mühendislik Fakültesi",
      department: "Bilgisayar Mühendisliği",
      graduationYear: 2028,
      termsAccepted: true,
      privacyAccepted: false,
    });
    expect(parsed.success).toBe(false);
  });

  it("requires a meaningful reason when suspending an account", () => {
    expect(moderationInputSchema.safeParse({ reportId: "report-1", action: "SUSPEND", notes: "spam" }).success).toBe(false);
    expect(moderationInputSchema.safeParse({ reportId: "report-1", action: "SUSPEND", notes: "Tekrarlanan kimlik avı bağlantıları." }).success).toBe(true);
  });

  it("accepts campus user profile reports", () => {
    expect(reportInputSchema.safeParse({ subjectType: "USER", subjectId: "user-1", reason: "HARASSMENT", details: "" }).success).toBe(true);
  });

  it("accepts message reports and rejects unknown report fields", () => {
    expect(reportInputSchema.safeParse({ subjectType: "MESSAGE", subjectId: "message-1", reason: "HARASSMENT", details: "Israrlı mesaj" }).success).toBe(true);
    expect(reportInputSchema.safeParse({ subjectType: "MESSAGE", subjectId: "message-1", reason: "HARASSMENT", details: "", ownerId: "other" }).success).toBe(false);
  });

  it("validates connection actions and message length", () => {
    expect(connectionRequestSchema.safeParse({ userId: "user-2" }).success).toBe(true);
    expect(connectionActionSchema.safeParse({ action: "ACCEPT" }).success).toBe(true);
    expect(connectionActionSchema.safeParse({ action: "IGNORE" }).success).toBe(false);
    expect(messageInputSchema.parse({ body: "  Merhaba kampüs  " }).body).toBe("Merhaba kampüs");
    expect(messageInputSchema.safeParse({ body: "x".repeat(1501) }).success).toBe(false);
  });

  it("requires notification ids unless all notifications are selected", () => {
    expect(notificationReadSchema.safeParse({ ids: [], all: false }).success).toBe(false);
    expect(notificationReadSchema.safeParse({ ids: [], all: true }).success).toBe(true);
  });

  it("validates admin event review payloads", () => {
    expect(adminEventCandidateReviewSchema.safeParse({ candidateId: "candidate-1", action: "APPROVE" }).success).toBe(true);
    expect(adminEventCandidateReviewSchema.safeParse({ candidateId: "candidate-1", action: "REJECT", rejectionReason: "" }).success).toBe(false);
    expect(adminEventCandidateReviewSchema.safeParse({ candidateId: "candidate-1", action: "REJECT", rejectionReason: "Resmî kaynakla doğrulanamadı." }).success).toBe(true);
  });
});
