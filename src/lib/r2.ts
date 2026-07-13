import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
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
      process.env.R2_BUCKET_NAME &&
      process.env.R2_PUBLIC_URL,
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

export async function uploadToR2(
  bytes: Uint8Array,
  metadata: FileMetadata,
  userId: string,
): Promise<{ fileUrl: string; key: string }> {
  if (!isR2Configured()) {
    throw new Error("R2 storage is not configured.");
  }

  const bucket = process.env.R2_BUCKET_NAME!;
  const publicUrl = process.env.R2_PUBLIC_URL!.replace(/\/$/, "");
  const key = `${userId}/${crypto.randomUUID()}-${safeFileName(metadata.name)}`;
  const disposition = `${metadata.type.startsWith("image/") ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(safeFileName(metadata.name))}`;

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentLength: bytes.byteLength,
      ContentType: metadata.type,
      ContentDisposition: disposition,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  return { fileUrl: `${publicUrl}/${key}`, key };
}

export async function downloadFromR2(fileUrl: string): Promise<{
  bytes: Uint8Array;
  contentType?: string;
}> {
  if (!isR2Configured()) {
    throw new Error("R2 storage is not configured.");
  }

  const publicUrl = new URL(process.env.R2_PUBLIC_URL!);
  const sourceUrl = new URL(fileUrl);
  if (sourceUrl.origin !== publicUrl.origin) {
    throw new Error("Resource URL does not belong to the configured R2 bucket.");
  }

  const basePath = publicUrl.pathname.replace(/\/+$/, "");
  if (basePath && !sourceUrl.pathname.startsWith(`${basePath}/`)) {
    throw new Error("Resource URL is outside the configured R2 path.");
  }

  const key = decodeURIComponent(
    sourceUrl.pathname.slice(basePath.length).replace(/^\/+/, ""),
  );
  if (!key || key.includes("\0")) {
    throw new Error("Resource object key is invalid.");
  }

  const object = await getR2Client().send(
    new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
    }),
  );
  if (!object.Body) {
    throw new Error("R2 resource has no body.");
  }

  return {
    bytes: await object.Body.transformToByteArray(),
    contentType: object.ContentType,
  };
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
