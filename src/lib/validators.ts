import { z } from "zod";

import { isTurkishAcademicEmail, normalizeAcademicEmail } from "@/lib/academic-email-core";
import { DEMO_STUDENT_ACCOUNT_IDS } from "@/lib/demo-students";

const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, "Bağlantı çok uzun.")
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, "Geçerli bir http veya https bağlantısı girin.");

const storedFileUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) =>
      value.startsWith("/api/demo-files/") ||
      value.startsWith("/api/files/"),
    "Dosya bağlantısı güvenli değil.",
  );

export const entityIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, "Geçersiz kayıt kimliği.");

export const adminStudentPreviewSchema = z
  .object({ universityId: entityIdSchema })
  .strict();

export const demoStudentLoginSchema = z
  .object({
    accountId: z.enum(DEMO_STUDENT_ACCOUNT_IDS),
    password: z.string().min(12, "Tanıtım parolası en az 12 karakter olmalı.").max(128),
  })
  .strict();

export const resourceInputSchema = z
  .object({
    title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(120),
    description: z.string().trim().max(600).optional().default(""),
    courseCode: z
      .string()
      .trim()
      .max(24)
      .transform((value) => value.toUpperCase()),
    category: z.enum(["NOTE", "SLIDE", "EXAM", "BOOK", "LINK", "OTHER"]),
    url: z.union([httpUrlSchema, z.literal("")]).optional(),
    fileUrl: storedFileUrlSchema.optional(),
    storedObjectId: entityIdSchema.optional(),
    fileName: z.string().trim().max(180).optional(),
    fileSize: z.number().int().positive().max(4 * 1024 * 1024).optional(),
    mimeType: z.string().trim().max(120).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
    rightsConfirmed: z.literal(true),
  })
  .strict()
  .refine((data) => data.url || data.fileUrl, {
    message: "Bir dosya veya bağlantı ekleyin.",
    path: ["url"],
  })
  .refine(
    (data) => ["LINK", "BOOK", "OTHER"].includes(data.category) || data.courseCode.length >= 2,
    {
      message: "Ders kaynağı için ders kodu gerekli.",
      path: ["courseCode"],
    },
  );

export const resourceUpdateSchema = z
  .object({
    title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(120),
    description: z.string().trim().max(600).default(""),
    courseCode: z.string().trim().max(24).transform((value) => value.toUpperCase()),
    category: z.enum(["NOTE", "SLIDE", "EXAM", "BOOK", "LINK", "OTHER"]),
    url: z.union([httpUrlSchema, z.literal("")]).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
    rightsConfirmed: z.literal(true),
  })
  .strict()
  .refine(
    (data) => ["LINK", "BOOK", "OTHER"].includes(data.category) || data.courseCode.length >= 2,
    { message: "Ders kaynağı için ders kodu gerekli.", path: ["courseCode"] },
  );

export const moderationInputSchema = z
  .object({
    reportId: entityIdSchema,
    action: z.enum(["DISMISS", "HIDE", "REMOVE", "RESTORE", "SUSPEND"]),
    notes: z.string().trim().max(1000).default(""),
  })
  .strict()
  .refine((data) => data.action !== "SUSPEND" || data.notes.length >= 10, {
    message: "Hesap kısıtlaması için en az 10 karakterlik gerekçe yazın.",
    path: ["notes"],
  });

export const userModerationInputSchema = z
  .object({
    action: z.literal("RESTORE"),
    notes: z.string().trim().max(1000).default(""),
  })
  .strict();

export const notificationReadSchema = z
  .object({
    ids: z.array(entityIdSchema).max(50).default([]),
    all: z.boolean().default(false),
  })
  .strict()
  .refine((data) => data.all || data.ids.length > 0, {
    message: "Okundu olarak işaretlenecek bildirimleri seçin.",
    path: ["ids"],
  });

export const academicEmailRequestSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Geçerli bir e-posta adresi girin.")
      .max(254)
      .transform(normalizeAcademicEmail)
      .refine(isTurkishAcademicEmail, ".edu.tr uzantılı akademik e-posta adresini girin."),
  })
  .strict();

export type ResourceInput = z.infer<typeof resourceInputSchema>;

export const postInputSchema = z
  .object({
    content: z.string().trim().min(3, "Paylaşım en az 3 karakter olmalı.").max(2000),
    type: z.enum(["UPDATE", "QUESTION", "RESOURCE"]).default("UPDATE"),
    imageUrl: storedFileUrlSchema.optional(),
    storedObjectId: entityIdSchema.optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
  })
  .strict();

export const replyInputSchema = z
  .object({
    content: z.string().trim().min(1, "Yanıt boş olamaz.").max(600),
  })
  .strict();

export const profileInputSchema = z
  .object({
    headline: z.string().trim().max(120),
    faculty: z.string().trim().max(120).default(""),
    department: z.string().trim().min(2, "Bölüm bilgisi gerekli.").max(120),
    graduationYear: z.number().int().min(1950).max(2100).nullable().optional(),
    campusRole: z.enum(["STUDENT", "GRADUATE", "STAFF"]),
    portfolioUrl: z.union([httpUrlSchema, z.literal("")]).default(""),
    bio: z.string().trim().max(1200),
    skills: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  })
  .strict();

export const onboardingInputSchema = z
  .object({
    universityExternalId: z.number().int().positive(),
    campusRole: z.enum(["STUDENT", "GRADUATE", "STAFF"]),
    faculty: z.string().trim().max(120).default(""),
    department: z.string().trim().min(2, "Bölüm veya program bilgisi gerekli.").max(120),
    graduationYear: z.number().int().min(1950).max(2100).nullable().optional(),
    termsAccepted: z.literal(true),
    privacyAccepted: z.literal(true),
  })
  .strict();

export const eventInputSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10).max(1500),
    organizer: z.string().trim().min(2).max(120),
    category: z.string().trim().min(2).max(40),
    location: z.string().trim().min(2).max(180),
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }).nullable().optional(),
    capacity: z.number().int().min(1).max(10_000).nullable().optional(),
    coverColor: z.enum(["blue", "mint", "saffron", "coral", "violet"]),
    tags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
  })
  .strict()
  .refine((data) => !data.endsAt || new Date(data.endsAt) > new Date(data.startsAt), {
    message: "Bitiş zamanı başlangıçtan sonra olmalı.",
    path: ["endsAt"],
  });

export const communityInputSchema = z
  .object({
    name: z.string().trim().min(3).max(100),
    description: z.string().trim().min(10).max(800),
    category: z.string().trim().min(2).max(40),
    coverColor: z.enum(["blue", "mint", "saffron", "coral", "violet"]),
  })
  .strict();

export const scheduleInputSchema = z
  .object({
    title: z.string().trim().min(2).max(100),
    code: z.string().trim().max(24).default(""),
    location: z.string().trim().min(2).max(120),
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    kind: z.enum(["CLASS", "LAB", "EVENT", "DEADLINE"]),
    accent: z.enum(["blue", "mint", "saffron", "coral"]),
  })
  .strict()
  .refine((data) => new Date(data.endsAt) >= new Date(data.startsAt), {
    message: "Bitiş zamanı başlangıçtan önce olamaz.",
    path: ["endsAt"],
  });

export const reportInputSchema = z
  .object({
    subjectType: z.enum(["POST", "REPLY", "RESOURCE", "EVENT", "COMMUNITY", "USER", "MESSAGE"]),
    subjectId: entityIdSchema,
    reason: z.enum(["SPAM", "HARASSMENT", "PRIVACY", "COPYRIGHT", "MISLEADING", "OTHER"]),
    details: z.string().trim().max(500).default(""),
  })
  .strict();

export type ReportInput = z.infer<typeof reportInputSchema>;

export const eventCandidateModerationSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT"]),
    rejectionReason: z.string().trim().max(1000).default(""),
  })
  .strict()
  .refine((data) => data.action !== "REJECT" || data.rejectionReason.length >= 5, {
    message: "Ret gerekçesi en az 5 karakter olmalı.",
    path: ["rejectionReason"],
  });

export const adminEventCandidateReviewSchema = z
  .object({
    candidateId: entityIdSchema,
    action: z.enum(["APPROVE", "REJECT"]),
    rejectionReason: z.string().trim().max(1000).default(""),
  })
  .strict()
  .refine((data) => data.action !== "REJECT" || data.rejectionReason.length >= 5, {
    message: "Ret gerekçesi en az 5 karakter olmalı.",
    path: ["rejectionReason"],
  });

export const eventSourceInputSchema = z
  .object({
    universityId: entityIdSchema,
    name: z.string().trim().min(3).max(160),
    feedUrl: z.string().trim().url().max(2048),
    kind: z.enum(["RSS", "ICS", "SDU_JSON"]),
    fetchIntervalMinutes: z.union([z.literal(1440), z.literal(10080)]).default(1440),
  })
  .strict();

export const connectionRequestSchema = z
  .object({ userId: entityIdSchema })
  .strict();

export const connectionActionSchema = z
  .object({ action: z.enum(["ACCEPT", "DECLINE"]) })
  .strict();

export const messageInputSchema = z
  .object({
    body: z.string().trim().min(1, "Mesaj boş olamaz.").max(1500, "Mesaj en fazla 1500 karakter olabilir."),
  })
  .strict();
