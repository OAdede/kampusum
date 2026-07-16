import "server-only";

import {
  DeleteObjectsCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import type { FileMetadata } from "@/lib/file-validation";

let r2Client: S3Client | null = null;

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME,
  );
}

function getR2Client(): S3Client {
  if (r2Client) return r2Client;

  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("R2 credentials are not configured.");
  }

  r2Client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  return r2Client;
}

function safeFileName(fileName: string): string {
  const extension = fileName.includes(".")
    ? `.${fileName.split(".").pop()?.toLowerCase()}`
    : "";
  const base = fileName
    .replace(/\.[^/.]+$/, "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);

  return `${base || "kaynak"}${extension}`;
}

export function protectedR2Url(key: string): string {
  return `/api/files/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function uploadToR2(
  bytes: Uint8Array,
  metadata: FileMetadata,
  universitySlug: string,
  userId: string,
): Promise<{ fileUrl: string; key: string }> {
  if (!isR2Configured()) {
    throw new Error("R2 storage is not configured.");
  }

  const bucket = process.env.R2_BUCKET_NAME!;
  const key = `${universitySlug}/${userId}/${crypto.randomUUID()}-${safeFileName(metadata.name)}`;
  const disposition = `${metadata.type.startsWith("image/") ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(safeFileName(metadata.name))}`;

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentLength: bytes.byteLength,
      ContentType: metadata.type,
      ContentDisposition: disposition,
      CacheControl: "private, no-store",
    }),
  );

  return { fileUrl: protectedR2Url(key), key };
}

export function getR2ClientForServer(): S3Client {
  return getR2Client();
}

export async function deleteFromR2(key: string): Promise<void> {
  if (!isR2Configured()) {
    throw new Error("R2 storage is not configured.");
  }

  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
    }),
  );
}

export function r2KeyFromProtectedUrl(fileUrl: string | null): string | null {
  if (!fileUrl?.startsWith("/api/files/")) return null;
  const encodedKey = fileUrl.slice("/api/files/".length);
  try {
    const key = encodedKey.split("/").map(decodeURIComponent).join("/");
    return key && !key.includes("..") ? key : null;
  } catch {
    return null;
  }
}

export async function deleteR2Prefix(prefix: string): Promise<void> {
  if (!isR2Configured()) throw new Error("R2 storage is not configured.");
  const bucket = process.env.R2_BUCKET_NAME!;
  let continuationToken: string | undefined;

  do {
    const page = await getR2Client().send(new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      ContinuationToken: continuationToken,
    }));
    const objects = (page.Contents || []).flatMap((object) => object.Key ? [{ Key: object.Key }] : []);
    if (objects.length) {
      await getR2Client().send(new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: objects, Quiet: true },
      }));
    }
    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);
}
