export const FILE_CONSTRAINTS = {
  // Vercel Functions reject request bodies above 4.5 MB. Keep room for
  // multipart framing while preserving server-side content validation.
  maxSize: 4 * 1024 * 1024,
  extensions: [
    ".pdf",
    ".docx",
    ".pptx",
    ".txt",
    ".md",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
  ],
  mimeTypes: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/markdown",
    "image/png",
    "image/jpeg",
    "image/webp",
  ],
} as const;

export interface FileMetadata {
  name: string;
  size: number;
  type: string;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validateFileMetadata(file: FileMetadata): FileValidationResult {
  if (!file.name || file.name.length > 180 || /[\\/\0\r\n]/.test(file.name)) {
    return { valid: false, error: "Dosya adı geçersiz." };
  }

  if (file.size <= 0) {
    return { valid: false, error: "Dosya boş olamaz." };
  }

  if (file.size > FILE_CONSTRAINTS.maxSize) {
    return { valid: false, error: "Dosya boyutu 4 MB sınırını aşıyor." };
  }

  const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
  if (!(FILE_CONSTRAINTS.extensions as readonly string[]).includes(extension)) {
    return { valid: false, error: "Bu dosya uzantısı desteklenmiyor." };
  }

  if (!(FILE_CONSTRAINTS.mimeTypes as readonly string[]).includes(file.type)) {
    return { valid: false, error: "Dosya türü doğrulanamadı." };
  }

  return { valid: true };
}

function hasBytes(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return signature.every((value, index) => bytes[offset + index] === value);
}

function hasSafeOfficeArchiveStructure(bytes: Uint8Array, extension: string): boolean {
  const archiveText = new TextDecoder("latin1").decode(bytes);
  const requiredFolder = extension === ".docx" ? "word/" : "ppt/";
  const suspiciousEntry = /(?:^|\/)[^/]+\.(?:exe|dll|com|scr|js|jse|vbs|vbe|cmd|bat|ps1|msi)(?:$|[\0\r\n])/i;
  return (
    archiveText.includes("[Content_Types].xml") &&
    archiveText.includes("_rels/.rels") &&
    archiveText.includes(requiredFolder) &&
    !suspiciousEntry.test(archiveText)
  );
}

export function validateFileContent(
  bytes: Uint8Array,
  file: FileMetadata,
): FileValidationResult {
  const metadata = validateFileMetadata(file);
  if (!metadata.valid) return metadata;

  const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
  const valid =
    (extension === ".pdf" && hasBytes(bytes, [0x25, 0x50, 0x44, 0x46])) ||
    (extension === ".png" &&
      hasBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
    ([".jpg", ".jpeg"].includes(extension) && hasBytes(bytes, [0xff, 0xd8, 0xff])) ||
    (extension === ".webp" &&
      hasBytes(bytes, [0x52, 0x49, 0x46, 0x46]) &&
      hasBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)) ||
    ([".docx", ".pptx"].includes(extension) &&
      (hasBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
        hasBytes(bytes, [0x50, 0x4b, 0x05, 0x06]) ||
        hasBytes(bytes, [0x50, 0x4b, 0x07, 0x08])) &&
      hasSafeOfficeArchiveStructure(bytes, extension)) ||
    ([".txt", ".md"].includes(extension) && !bytes.slice(0, 4096).includes(0));

  return valid
    ? { valid: true }
    : { valid: false, error: "Dosyanın içeriği uzantısı ve türüyle eşleşmiyor." };
}
