import "server-only";

import type { Prisma, StoredObjectPurpose } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { deleteFromR2, isR2Configured, protectedR2Url } from "@/lib/r2";

type TransactionClient = Prisma.TransactionClient;

export class StoredObjectAccessError extends Error {
  constructor(message = "Yüklenen dosya kullanılamıyor.") {
    super(message);
    this.name = "StoredObjectAccessError";
  }
}

export async function claimStoredObject(
  tx: TransactionClient,
  input: {
    id: string;
    ownerId: string;
    universityId: string;
    purpose: StoredObjectPurpose;
  },
): Promise<{
  id: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}> {
  const object = await tx.storedObject.findFirst({
    where: {
      id: input.id,
      ownerId: input.ownerId,
      universityId: input.universityId,
      purpose: input.purpose,
      status: "PENDING",
    },
    select: {
      id: true,
      key: true,
      fileName: true,
      fileSize: true,
      mimeType: true,
      post: { select: { id: true } },
      resource: { select: { id: true } },
    },
  });
  if (!object || object.post || object.resource) throw new StoredObjectAccessError();
  const activated = await tx.storedObject.updateMany({
    where: { id: object.id, status: "PENDING" },
    data: { status: "ACTIVE", activatedAt: new Date() },
  });
  if (activated.count !== 1) throw new StoredObjectAccessError();
  return {
    id: object.id,
    fileUrl: protectedR2Url(object.key),
    fileName: object.fileName,
    fileSize: object.fileSize,
    mimeType: object.mimeType,
  };
}

export async function revokeStoredObject(
  tx: TransactionClient,
  storedObjectId: string | null | undefined,
): Promise<void> {
  if (!storedObjectId) return;

  const object = await tx.storedObject.findUnique({
    where: { id: storedObjectId },
    select: { id: true, key: true, status: true },
  });
  if (!object || object.status === "DELETED") return;

  await tx.storedObject.update({
    where: { id: object.id },
    data: { status: "REVOKED", revokedAt: new Date() },
  });
  await tx.backgroundJob.upsert({
    where: { idempotencyKey: `file-delete:${object.id}` },
    create: {
      type: "FILE_DELETE",
      idempotencyKey: `file-delete:${object.id}`,
      payload: { storedObjectId: object.id, key: object.key },
    },
    update: {},
  });
}

export async function processFileDeleteJob(payload: Prisma.JsonValue) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Invalid file deletion payload.");
  }
  const storedObjectId = payload.storedObjectId;
  const key = payload.key;
  if (typeof storedObjectId !== "string" || typeof key !== "string") {
    throw new Error("Invalid file deletion payload.");
  }

  const prisma = getPrisma();
  const object = await prisma.storedObject.findUnique({
    where: { id: storedObjectId },
    select: { id: true, key: true, status: true },
  });
  if (!object || object.status === "DELETED") return { deleted: true };
  if (object.key !== key) throw new Error("Stored object key mismatch.");
  if (!isR2Configured()) throw new Error("R2 storage is not configured.");

  await deleteFromR2(key);
  await prisma.storedObject.update({
    where: { id: object.id },
    data: { status: "DELETED", deletedAt: new Date() },
  });
  return { deleted: true };
}

export async function cleanupOrphanedStoredObjects(limit = 100): Promise<number> {
  const prisma = getPrisma();
  const pending = await prisma.storedObject.findMany({
    where: {
      status: "PENDING",
      createdAt: { lt: new Date(Date.now() - 24 * 60 * 60_000) },
    },
    orderBy: { createdAt: "asc" },
    take: Math.min(Math.max(limit, 1), 500),
    select: { id: true },
  });
  if (!pending.length) return 0;
  await prisma.$transaction(async (tx) => {
    for (const object of pending) await revokeStoredObject(tx, object.id);
  });
  return pending.length;
}
