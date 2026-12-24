import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { protectPdfWithPassword } from "../src/utils/pdfAdvancedTools.js";
import { buildDocxBlob, buildXlsxBlob, buildPptxBlob } from "../src/utils/officeDocs.js";

describe("pdfAdvancedTools & officeDocs", () => {
  it("encrypts a PDF with RC4-128 so it requires the password to open", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([500, 300]);
    page.drawText("SarkariFormat Protected Test", { x: 24, y: 150, size: 14 });
    const rawBytes = await doc.save();

    const result = await protectPdfWithPassword(rawBytes, {
      userPassword: "exam2026",
    });

    expect(result.bytes.byteLength).toBeGreaterThan(200);

    await expect(
      pdfjsLib.getDocument({ data: new Uint8Array(result.bytes), verbosity: 0 }).promise
    ).rejects.toThrow();

    const unlocked = await pdfjsLib.getDocument({
      data: new Uint8Array(result.bytes),
      password: "exam2026",
      verbosity: 0,
    }).promise;
    expect(unlocked.numPages).toBe(1);
    const p1 = await unlocked.getPage(1);
    const txt = await p1.getTextContent();
    expect(txt.items.map((i) => i.str).join("")).toContain("SarkariFormat Protected");
    await unlocked.cleanup?.();
  });

  it("builds valid DOCX, XLSX, and PPTX OpenXML archives", async () => {
    const docx = await buildDocxBlob(["Line 1", "Line 2"], "Exam Title");
    const xlsx = await buildXlsxBlob([{ name: "Marks", rows: [["Roll", "Score"], ["101", "95"]] }]);
    const pptx = await buildPptxBlob([{ text: "Slide One" }]);

    expect(docx.size).toBeGreaterThan(300);
    expect(xlsx.size).toBeGreaterThan(300);
    expect(pptx.size).toBeGreaterThan(500);
  });
});
