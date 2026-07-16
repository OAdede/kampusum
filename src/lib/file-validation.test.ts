import { describe, expect, it } from "vitest";
import { FILE_CONSTRAINTS, validateFileContent, validateFileMetadata } from "@/lib/file-validation";

describe("validateFileMetadata", () => {
  it("accepts a PDF inside the size limit", () => {
    expect(
      validateFileMetadata({
        name: "yapay-zeka-notlari.pdf",
        size: 2 * 1024 * 1024,
        type: "application/pdf",
      }),
    ).toEqual({ valid: true });
  });

  it("rejects empty files", () => {
    expect(
      validateFileMetadata({ name: "bos.pdf", size: 0, type: "application/pdf" }),
    ).toMatchObject({ valid: false });
  });

  it("rejects files over 4 MB", () => {
    expect(
      validateFileMetadata({
        name: "buyuk.pdf",
        size: FILE_CONSTRAINTS.maxSize + 1,
        type: "application/pdf",
      }).error,
    ).toContain("4 MB");
  });

  it("checks both extension and MIME type", () => {
    expect(
      validateFileMetadata({
        name: "zararli.exe",
        size: 1024,
        type: "application/octet-stream",
      }),
    ).toMatchObject({ valid: false });
  });

  it("rejects path-like file names", () => {
    expect(
      validateFileMetadata({ name: "../notlar.pdf", size: 1024, type: "application/pdf" }),
    ).toMatchObject({ valid: false });
  });
});

describe("validateFileContent", () => {
  it("accepts a PDF signature", () => {
    expect(
      validateFileContent(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), {
        name: "notlar.pdf",
        size: 5,
        type: "application/pdf",
      }),
    ).toEqual({ valid: true });
  });

  it("rejects executable content renamed as PDF", () => {
    expect(
      validateFileContent(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]), {
        name: "notlar.pdf",
        size: 4,
        type: "application/pdf",
      }),
    ).toMatchObject({ valid: false });
  });

  it("rejects a generic ZIP renamed as an Office document", () => {
    expect(
      validateFileContent(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00]), {
        name: "notlar.docx",
        size: 5,
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    ).toMatchObject({ valid: false });
  });
});
