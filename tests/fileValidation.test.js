import { describe, expect, it } from "vitest";
import {
  MAX_UPLOAD_BYTES,
  hasPdfMagicBytes,
  validateImageFile,
  validatePdfFile,
} from "../src/utils/fileValidation.js";

function makeFakeFile({ name, type, size }) {
  return { name, type, size };
}

describe("validateImageFile", () => {
  it("rejects missing or empty files", () => {
    expect(validateImageFile(null).valid).toBe(false);
    expect(
      validateImageFile(makeFakeFile({ name: "empty.jpg", type: "image/jpeg", size: 0 })).valid
    ).toBe(false);
  });

  it("rejects files larger than 25 MB", () => {
    const oversized = makeFakeFile({
      name: "huge.jpg",
      type: "image/jpeg",
      size: MAX_UPLOAD_BYTES + 1,
    });
    const res = validateImageFile(oversized);
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/25 MB/);
  });

  it("rejects SVG images for security and raster-only compatibility", () => {
    const svgByMime = makeFakeFile({
      name: "vector.png",
      type: "image/svg+xml",
      size: 2048,
    });
    const svgByExt = makeFakeFile({
      name: "vector.svg",
      type: "",
      size: 2048,
    });
    expect(validateImageFile(svgByMime).valid).toBe(false);
    expect(validateImageFile(svgByExt).valid).toBe(false);
  });

  it("accepts valid JPG, PNG, and WebP files within 25 MB", () => {
    expect(
      validateImageFile(makeFakeFile({ name: "photo.jpg", type: "image/jpeg", size: 45000 })).valid
    ).toBe(true);
    expect(
      validateImageFile(makeFakeFile({ name: "sign.png", type: "image/png", size: 12000 })).valid
    ).toBe(true);
    expect(
      validateImageFile(makeFakeFile({ name: "scan.webp", type: "image/webp", size: 18000 })).valid
    ).toBe(true);
  });
});

describe("validatePdfFile & hasPdfMagicBytes", () => {
  it("rejects empty, oversized, or non-PDF files", () => {
    expect(validatePdfFile(null).valid).toBe(false);
    expect(
      validatePdfFile(makeFakeFile({ name: "empty.pdf", type: "application/pdf", size: 0 })).valid
    ).toBe(false);
    expect(
      validatePdfFile(
        makeFakeFile({ name: "huge.pdf", type: "application/pdf", size: MAX_UPLOAD_BYTES + 10 })
      ).valid
    ).toBe(false);
    expect(
      validatePdfFile(makeFakeFile({ name: "script.exe", type: "application/octet-stream", size: 512 })).valid
    ).toBe(false);
  });

  it("accepts valid PDF metadata within 25 MB", () => {
    expect(
      validatePdfFile(makeFakeFile({ name: "marksheet.pdf", type: "application/pdf", size: 150000 }))
        .valid
    ).toBe(true);
  });

  it("detects %PDF- magic header bytes cleanly", () => {
    const validBytes = new TextEncoder().encode("%PDF-1.7\n1 0 obj");
    const paddedBytes = new TextEncoder().encode("  \n%PDF-1.4\n");
    const fakeBytes = new TextEncoder().encode("<html>not a pdf</html>");

    expect(hasPdfMagicBytes(validBytes)).toBe(true);
    expect(hasPdfMagicBytes(paddedBytes)).toBe(true);
    expect(hasPdfMagicBytes(fakeBytes)).toBe(false);
    expect(hasPdfMagicBytes(new Uint8Array([1, 2]))).toBe(false);
  });
});
