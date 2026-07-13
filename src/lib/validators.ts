import { z } from "zod";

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
    (value) => value.startsWith("/api/demo-files/") || value.startsWith("https://"),
    "Dosya bağlantısı güvenli değil.",
  );

export const entityIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, "Geçersiz kayıt kimliği.");

export const resourceInputSchema = z
  .object({
    title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(120),
    description: z.string().trim().max(600).optional().default(""),
    courseCode: z
      .string()
      .trim()
      .min(2, "Ders kodu gerekli.")
      .max(24)
      .transform((value) => value.toUpperCase()),
    category: z.enum(["NOTE", "SLIDE", "EXAM", "BOOK", "LINK", "OTHER"]),
    url: z.union([httpUrlSchema, z.literal("")]).optional(),
    fileUrl: storedFileUrlSchema.optional(),
    fileName: z.string().trim().max(180).optional(),
    fileSize: z.number().int().positive().max(10 * 1024 * 1024).optional(),
    mimeType: z.string().trim().max(120).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
  })
  .strict()
  .refine((data) => data.url || data.fileUrl, {
    message: "Bir dosya veya bağlantı ekleyin.",
    path: ["url"],
  });

export type ResourceInput = z.infer<typeof resourceInputSchema>;

export const postInputSchema = z
  .object({
    content: z.string().trim().min(3, "Paylaşım en az 3 karakter olmalı.").max(2000),
    type: z.enum(["UPDATE", "QUESTION", "RESOURCE"]).default("UPDATE"),
    imageUrl: storedFileUrlSchema.optional(),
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
    headline: z.string().trim().min(3, "Kısa tanıtım gerekli.").max(120),
    department: z.string().trim().min(2, "Bölüm bilgisi gerekli.").max(120),
    portfolioUrl: z.union([httpUrlSchema, z.literal("")]).default(""),
    bio: z.string().trim().min(10, "Hakkımda alanı en az 10 karakter olmalı.").max(1200),
    skills: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  })
  .strict();
