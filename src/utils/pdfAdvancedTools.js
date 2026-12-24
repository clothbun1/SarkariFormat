/**
 * 100% Client-Side Advanced PDF Utilities:
 * Summarize, Edit Text, Sign, Watermark, PDF->Excel, PDF->PowerPoint, and RC4-128 Protect.
 */

import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFString,
  StandardFonts,
  degrees,
  rgb,
} from "pdf-lib";
import { buildPptxBlob, buildXlsxBlob } from "./officeDocs.js";
import { formatKB, yieldToUi } from "./pdfTools.js";
import {
  MAX_PDF_PAGES,
  MAX_UPLOAD_BYTES,
  hasPdfMagicBytes,
} from "./fileValidation.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function hexToRgbTuple(hex = "#4F46E5") {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return [0.88, 0.11, 0.28];
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return [0.88, 0.11, 0.28];
  return [
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
  ];
}

function isWinAnsiSafe(text = "") {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code > 0xff) return false;
  }
  return true;
}

function renderUnicodeTextToPngBytes(text, { fontSize = 18, colorHex = "#0F172A", bold = false } = {}) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const scale = 2;
  const pxSize = Math.max(12, fontSize) * scale;
  const font = `${bold ? "bold " : ""}${pxSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.font = font;
  const lines = String(text || "").split(/\r?\n/);
  const maxW = Math.max(40, ...lines.map((l) => Math.ceil(ctx.measureText(l).width)));
  const lineH = Math.ceil(pxSize * 1.3);

  canvas.width = maxW + 16;
  canvas.height = Math.max(24, lines.length * lineH + 12);
  ctx.font = font;
  ctx.fillStyle = colorHex;
  ctx.textBaseline = "top";
  lines.forEach((l, i) => {
    ctx.fillText(l, 8, 6 + i * lineH);
  });

  return canvas.toDataURL("image/png");
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = String(dataUrl).split(",")[1] || "";
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function openPdfJsDocument(fileOrBytes) {
  const raw =
    fileOrBytes instanceof Uint8Array
      ? fileOrBytes
      : new Uint8Array(await fileOrBytes.arrayBuffer());
  if (raw.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("PDF exceeds the 25 MB browser processing limit.");
  }
  if (!hasPdfMagicBytes(raw)) {
    throw new Error("Selected file does not have a valid PDF header.");
  }
  const copy = new Uint8Array(raw);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  return { pdf, loadingTask, raw };
}

/**
 * Extracts per-page text, coordinate-clustered table rows, and an extractive summary.
 */
export async function extractPdfTextAndSummary(fileOrBytes, { onProgress } = {}) {
  const { pdf, loadingTask } = await openPdfJsDocument(fileOrBytes);
  try {
    const numPages = pdf.numPages;
    if (numPages > MAX_PDF_PAGES) {
      throw new Error(`PDF has ${numPages} pages (max ${MAX_PDF_PAGES} supported locally).`);
    }

    const pages = [];
    for (let pageNum = 1; pageNum <= numPages; pageNum += 1) {
      if (onProgress) {
        onProgress({
          stage: "extracting",
          percent: Math.round((pageNum / numPages) * 85),
          message: `Reading text on page ${pageNum} of ${numPages}...`,
        });
      }
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const rowBuckets = new Map();

      for (const item of content.items || []) {
        const str = String(item.str || "").trim();
        if (!str) continue;
        const x = Number(item.transform?.[4] || 0);
        const y = Number(item.transform?.[5] || 0);
        const yKey = Math.round(y / 5) * 5;
        if (!rowBuckets.has(yKey)) rowBuckets.set(yKey, []);
        rowBuckets.get(yKey).push({ x, str, width: Number(item.width || 0) });
      }

      const sortedY = Array.from(rowBuckets.keys()).sort((a, b) => b - a);
      const lines = [];
      const tableRows = [];

      for (const yKey of sortedY) {
        const rowItems = rowBuckets.get(yKey).sort((a, b) => a.x - b.x);
        lines.push(rowItems.map((i) => i.str).join(" "));

        const cells = [];
        let curCell = "";
        let prevEnd = null;
        for (const item of rowItems) {
          if (prevEnd !== null && item.x - prevEnd > 18) {
            cells.push(curCell.trim());
            curCell = item.str;
          } else {
            curCell = curCell ? `${curCell} ${item.str}` : item.str;
          }
          prevEnd = item.x + (item.width || item.str.length * 4);
        }
        if (curCell.trim()) cells.push(curCell.trim());
        if (cells.length > 0) tableRows.push(cells);
      }

      page.cleanup?.();
      pages.push({
        pageNumber: pageNum,
        text: lines.join("\n"),
        lines,
        tableRows,
      });
      await yieldToUi();
    }

    const fullText = pages.map((p) => p.text).filter(Boolean).join("\n\n");
    const cleanText = fullText.replace(/\s+/g, " ").trim();
    const words = cleanText ? cleanText.split(/\s+/) : [];
    const wordCount = words.length;
    const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

    // Extractive summarization by sentence term frequency
    const STOP_WORDS = new Set([
      "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
      "have", "has", "had", "will", "shall", "not", "but", "you", "your", "our",
      "can", "may", "all", "any", "into", "about", "page", "date", "name",
    ]);
    const freq = new Map();
    for (const w of words) {
      const norm = w.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (norm.length >= 3 && !STOP_WORDS.has(norm)) {
        freq.set(norm, (freq.get(norm) || 0) + 1);
      }
    }
    const topKeywords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k]) => k);

    const rawSentences = cleanText
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 25);

    const scored = rawSentences.map((sentence, idx) => {
      const tokens = sentence.toLowerCase().split(/\W+/);
      let score = 0;
      for (const t of tokens) {
        score += freq.get(t) || 0;
      }
      if (idx < 3) score *= 1.25;
      return { sentence, score: score / Math.max(5, tokens.length), idx };
    });

    const summarySentences = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .sort((a, b) => a.idx - b.idx)
      .map((item) => item.sentence);

    if (onProgress) {
      onProgress({ stage: "done", percent: 100, message: "Analysis complete!" });
    }

    return {
      numPages,
      pages,
      fullText,
      wordCount,
      readingMinutes,
      topKeywords,
      summarySentences,
      hasSelectableText: wordCount > 0,
    };
  } finally {
    await pdf?.cleanup?.();
    await loadingTask.destroy();
  }
}

function escapeCsvCell(val = "") {
  const s = String(val ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

/**
 * Converts detected PDF text lines/columns into .xlsx and .csv downloads.
 */
export async function convertPdfToExcelFiles(fileOrBytes, { onProgress } = {}) {
  const extracted = await extractPdfTextAndSummary(fileOrBytes, { onProgress });
  const sheets = extracted.pages.map((p) => ({
    name: `Page_${p.pageNumber}`,
    rows: p.tableRows.length > 0 ? p.tableRows : [["(No selectable text found on this page)"]],
  }));
  const combinedRows = extracted.pages.flatMap((p) =>
    p.tableRows.length > 0 ? p.tableRows : []
  );

  const xlsxBlob = await buildXlsxBlob(sheets);
  const csvText = combinedRows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\r\n");
  const csvBlob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });

  return {
    xlsxBlob,
    xlsxUrl: URL.createObjectURL(xlsxBlob),
    xlsxKB: formatKB(xlsxBlob.size),
    csvBlob,
    csvUrl: URL.createObjectURL(csvBlob),
    csvKB: formatKB(csvBlob.size),
    pageCount: extracted.numPages,
    rowCount: combinedRows.length,
    previewRows: combinedRows.slice(0, 12),
  };
}

/**
 * Renders PDF pages as PNG slides inside a real .pptx PowerPoint deck.
 */
export async function convertPdfToPptxFile(fileOrBytes, { scale = 1.6, onProgress } = {}) {
  const { pdf, loadingTask } = await openPdfJsDocument(fileOrBytes);
  try {
    const numPages = pdf.numPages;
    if (numPages > MAX_PDF_PAGES) {
      throw new Error(`PDF has ${numPages} pages (max ${MAX_PDF_PAGES} supported locally).`);
    }

    const slides = [];
    for (let p = 1; p <= numPages; p += 1) {
      if (onProgress) {
        onProgress({
          stage: "rendering",
          percent: Math.round((p / numPages) * 80),
          message: `Rendering slide ${p} of ${numPages}...`,
        });
      }
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      const pngBytes = new Uint8Array(await blob.arrayBuffer());
      slides.push({
        pngBytes,
        width: canvas.width,
        height: canvas.height,
      });
      page.cleanup?.();
      await yieldToUi();
    }

    if (onProgress) {
      onProgress({ stage: "saving", percent: 90, message: "Packaging .pptx slides..." });
    }
    const pptxBlob = await buildPptxBlob(slides);
    return {
      blob: pptxBlob,
      url: URL.createObjectURL(pptxBlob),
      sizeKB: formatKB(pptxBlob.size),
      slideCount: slides.length,
    };
  } finally {
    await pdf?.cleanup?.();
    await loadingTask.destroy();
  }
}

/**
 * Places a drawn or uploaded signature image onto selected PDF page(s).
 */
export async function signPdfDocument(
  pdfBytes,
  {
    signatureDataUrl,
    pageIndex = 0,
    xRatio = 0.62,
    yRatio = 0.78,
    widthRatio = 0.24,
    stampAllPages = false,
  }
) {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const sigBytes = dataUrlToUint8Array(signatureDataUrl);
  const isJpg = signatureDataUrl.startsWith("data:image/jpeg");
  const embedded = isJpg
    ? await pdfDoc.embedJpg(sigBytes)
    : await pdfDoc.embedPng(sigBytes);

  const pages = pdfDoc.getPages();
  const targetIndices = stampAllPages
    ? pages.map((_, idx) => idx)
    : [Math.max(0, Math.min(pages.length - 1, pageIndex))];

  const aspect = embedded.height / Math.max(1, embedded.width);

  for (const idx of targetIndices) {
    const page = pages[idx];
    const { width: pageW, height: pageH } = page.getSize();
    const drawW = pageW * widthRatio;
    const drawH = drawW * aspect;
    const x = Math.max(0, Math.min(pageW - drawW, xRatio * pageW));
    // UI yRatio is from top (0 = top edge, 1 = bottom edge)
    const yFromTop = yRatio * pageH;
    const y = Math.max(0, Math.min(pageH - drawH, pageH - yFromTop - drawH));

    page.drawImage(embedded, {
      x,
      y,
      width: drawW,
      height: drawH,
    });
  }

  const outBytes = await pdfDoc.save();
  const blob = new Blob([outBytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: formatKB(blob.size),
    pageCount: pages.length,
  };
}

/**
 * Adds styled text annotations (and optional whiteout cover rectangles) to PDF pages.
 */
export async function editTextInPdfDocument(pdfBytes, textAnnotations = []) {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  for (const item of textAnnotations) {
    const pageIdx = Math.max(0, Math.min(pages.length - 1, item.pageIndex || 0));
    const page = pages[pageIdx];
    const { width: pageW, height: pageH } = page.getSize();
    const fontSize = Math.max(8, Math.min(72, Number(item.fontSize) || 14));
    const x = Math.max(8, Math.min(pageW - 20, (item.xRatio ?? 0.1) * pageW));
    const yTop = (item.yRatio ?? 0.15) * pageH;
    const yBottom = Math.max(12, pageH - yTop - fontSize);

    if (item.whiteout) {
      const boxW = Math.max(40, (item.whiteoutWidthRatio || 0.28) * pageW);
      const boxH = Math.max(fontSize + 8, (item.whiteoutHeightRatio || 0.04) * pageH);
      page.drawRectangle({
        x: x - 4,
        y: yBottom - 4,
        width: boxW,
        height: boxH,
        color: rgb(1, 1, 1),
      });
    }

    const content = String(item.text || "").trim();
    if (!content) continue;

    if (isWinAnsiSafe(content)) {
      const [r, g, b] = hexToRgbTuple(item.colorHex || "#0F172A");
      page.drawText(content, {
        x,
        y: yBottom,
        size: fontSize,
        font: item.bold ? helveticaBold : helvetica,
        color: rgb(r, g, b),
        lineHeight: fontSize * 1.25,
      });
    } else {
      const dataUrl = renderUnicodeTextToPngBytes(content, {
        fontSize,
        colorHex: item.colorHex || "#0F172A",
        bold: Boolean(item.bold),
      });
      const png = await pdfDoc.embedPng(dataUrlToUint8Array(dataUrl));
      page.drawImage(png, {
        x,
        y: yBottom - 4,
        width: png.width / 2,
        height: png.height / 2,
      });
    }
  }

  const outBytes = await pdfDoc.save();
  const blob = new Blob([outBytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: formatKB(blob.size),
    pageCount: pages.length,
  };
}

/**
 * Stamps a customizable vector text watermark across PDF pages.
 */
export async function watermarkPdfDocument(
  pdfBytes,
  {
    text = "CONFIDENTIAL",
    fontSize = 44,
    opacity = 0.22,
    angle = -38,
    colorHex = "#4F46E5",
    layout = "diagonal", // "diagonal" | "tiled" | "footer"
  }
) {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const [r, g, b] = hexToRgbTuple(colorHex);
  const pages = pdfDoc.getPages();
  const cleanText = String(text || "WATERMARK").trim();
  const winAnsi = isWinAnsiSafe(cleanText);
  const pngFallback = winAnsi
    ? null
    : await pdfDoc.embedPng(
        dataUrlToUint8Array(
          renderUnicodeTextToPngBytes(cleanText, { fontSize, colorHex, bold: true })
        )
      );

  for (const page of pages) {
    const { width, height } = page.getSize();

    if (layout === "tiled") {
      const stepX = Math.max(180, width / 2.2);
      const stepY = Math.max(140, height / 3.2);
      for (let x = 40; x < width; x += stepX) {
        for (let y = 60; y < height; y += stepY) {
          if (winAnsi) {
            page.drawText(cleanText, {
              x,
              y,
              size: Math.max(16, fontSize * 0.65),
              font,
              color: rgb(r, g, b),
              opacity,
              rotate: degrees(angle),
            });
          } else {
            page.drawImage(pngFallback, {
              x,
              y,
              width: pngFallback.width / 2,
              height: pngFallback.height / 2,
              opacity,
              rotate: degrees(angle),
            });
          }
        }
      }
      continue;
    }

    if (layout === "footer") {
      const size = Math.min(20, Math.max(10, fontSize * 0.35));
      if (winAnsi) {
        const textW = font.widthOfTextAtSize(cleanText, size);
        page.drawText(cleanText, {
          x: Math.max(20, (width - textW) / 2),
          y: 22,
          size,
          font,
          color: rgb(r, g, b),
          opacity: Math.max(0.35, opacity),
        });
      } else {
        page.drawImage(pngFallback, {
          x: Math.max(20, (width - pngFallback.width / 2) / 2),
          y: 18,
          width: pngFallback.width / 2,
          height: pngFallback.height / 2,
          opacity: Math.max(0.35, opacity),
        });
      }
      continue;
    }

    // Center diagonal watermark
    if (winAnsi) {
      const textW = font.widthOfTextAtSize(cleanText, fontSize);
      const rad = (angle * Math.PI) / 180;
      const x = width / 2 - (textW / 2) * Math.cos(rad);
      const y = height / 2 - (textW / 2) * Math.sin(rad);
      page.drawText(cleanText, {
        x,
        y,
        size: fontSize,
        font,
        color: rgb(r, g, b),
        opacity,
        rotate: degrees(angle),
      });
    } else {
      page.drawImage(pngFallback, {
        x: Math.max(20, (width - pngFallback.width / 2) / 2),
        y: Math.max(20, (height - pngFallback.height / 2) / 2),
        width: pngFallback.width / 2,
        height: pngFallback.height / 2,
        opacity,
        rotate: degrees(angle),
      });
    }
  }

  const outBytes = await pdfDoc.save();
  const blob = new Blob([outBytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: formatKB(blob.size),
    pageCount: pages.length,
  };
}

// ================= Pure-JS Standard PDF RC4-128 Encryption (ISO 32000-1 R=3) =================

const PDF_PADDING = Uint8Array.from([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

function md5Bytes(inputBytes) {
  const bytes = Uint8Array.from(inputBytes);
  const bitLen = bytes.length * 8;
  const padLen = ((56 - ((bytes.length + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(bytes.length + 1 + padLen + 8);
  padded.set(bytes, 0);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, bitLen >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i += 1) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  for (let offset = 0; offset < padded.length; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j += 1) {
      M[j] = view.getUint32(offset + j * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i += 1) {
      let F;
      let g;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      const rot = s[i];
      B = (B + ((F << rot) | (F >>> (32 - rot)))) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, a0, true);
  ov.setUint32(4, b0, true);
  ov.setUint32(8, c0, true);
  ov.setUint32(12, d0, true);
  return out;
}

function rc4(key, data) {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i += 1) {
    j = (j + S[i] + key[i % key.length]) & 255;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }
  const out = new Uint8Array(data.length);
  let i = 0;
  j = 0;
  for (let idx = 0; idx < data.length; idx += 1) {
    i = (i + 1) & 255;
    j = (j + S[i]) & 255;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
    out[idx] = data[idx] ^ S[(S[i] + S[j]) & 255];
  }
  return out;
}

function padPassword(password = "") {
  const raw = new TextEncoder().encode(String(password));
  const out = new Uint8Array(32);
  const copyLen = Math.min(32, raw.length);
  out.set(raw.subarray(0, copyLen), 0);
  if (copyLen < 32) {
    out.set(PDF_PADDING.subarray(0, 32 - copyLen), copyLen);
  }
  return out;
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
    .join("");
}

function concatBytes(...arrays) {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function xorKey(key, val) {
  return Uint8Array.from(key, (b) => b ^ val);
}

function computeOwnerEntryR3(ownerPassword, userPassword) {
  let digest = md5Bytes(padPassword(ownerPassword || userPassword));
  for (let i = 0; i < 50; i += 1) {
    digest = md5Bytes(digest);
  }
  const ownerKey = digest.subarray(0, 16);
  let enc = rc4(ownerKey, padPassword(userPassword));
  for (let i = 1; i <= 19; i += 1) {
    enc = rc4(xorKey(ownerKey, i), enc);
  }
  return enc;
}

function computeEncryptionKeyR3(userPassword, ownerEntry, permissionsInt, docId) {
  const pBytes = new Uint8Array(4);
  new DataView(pBytes.buffer).setInt32(0, permissionsInt, true);
  let hash = md5Bytes(concatBytes(padPassword(userPassword), ownerEntry, pBytes, docId));
  for (let i = 0; i < 50; i += 1) {
    hash = md5Bytes(hash.subarray(0, 16));
  }
  return hash.subarray(0, 16);
}

function computeUserEntryR3(encryptionKey, docId) {
  const digest = md5Bytes(concatBytes(PDF_PADDING, docId));
  let enc = rc4(encryptionKey, digest);
  for (let i = 1; i <= 19; i += 1) {
    enc = rc4(xorKey(encryptionKey, i), enc);
  }
  return concatBytes(enc, new Uint8Array(16));
}

function encryptObjectStringsInPlace(value, objKey) {
  if (value instanceof PDFHexString) {
    const raw = value.asBytes();
    const enc = rc4(objKey, raw);
    return PDFHexString.of(bytesToHex(enc));
  }
  if (value instanceof PDFString) {
    const raw = value.asBytes();
    const enc = rc4(objKey, raw);
    return PDFHexString.of(bytesToHex(enc));
  }
  if (value instanceof PDFArray) {
    for (let i = 0; i < value.size(); i += 1) {
      const child = value.get(i);
      const replaced = encryptObjectStringsInPlace(child, objKey);
      if (replaced !== child) {
        value.set(i, replaced);
      }
    }
    return value;
  }
  if (value instanceof PDFDict) {
    for (const [key, child] of value.entries()) {
      const replaced = encryptObjectStringsInPlace(child, objKey);
      if (replaced !== child) {
        value.set(key, replaced);
      }
    }
    return value;
  }
  if (value instanceof PDFRawStream) {
    encryptObjectStringsInPlace(value.dict, objKey);
    value.contents = rc4(objKey, value.contents);
    return value;
  }
  return value;
}

/**
 * Applies standard PDF RC4-128 password protection locally in the browser.
 */
export async function protectPdfWithPassword(
  pdfBytes,
  { userPassword, ownerPassword = "", allowPrint = true, allowCopy = false }
) {
  const cleanPass = String(userPassword || "");
  if (!cleanPass) {
    throw new Error("Please enter a password to protect the PDF.");
  }

  const pdfDoc = await PDFDocument.load(pdfBytes);
  const docId = new Uint8Array(16);
  crypto.getRandomValues(docId);

  // Standard PDF permissions bitmask (bits 1-2 must be 0, bits 7-8 = 1, bits 13-32 = 1)
  let permissions = -3904; // 0xFFFFF0C0: restricted baseline with required reserved bits
  if (allowPrint) permissions |= 0b0000_0100; // bit 3: print
  if (allowCopy) permissions |= 0b0001_0000; // bit 5: copy/extract

  const ownerEntry = computeOwnerEntryR3(ownerPassword || cleanPass, cleanPass);
  const fileKey = computeEncryptionKeyR3(cleanPass, ownerEntry, permissions, docId);
  const userEntry = computeUserEntryR3(fileKey, docId);

  // Encrypt all indirect objects before registering /Encrypt dict
  for (const [ref, obj] of pdfDoc.context.enumerateIndirectObjects()) {
    const objNum = ref.objectNumber;
    const genNum = ref.generationNumber || 0;
    const salt = new Uint8Array([
      objNum & 0xff,
      (objNum >> 8) & 0xff,
      (objNum >> 16) & 0xff,
      genNum & 0xff,
      (genNum >> 8) & 0xff,
    ]);
    const objKey = md5Bytes(concatBytes(fileKey, salt)).subarray(0, 16);
    const updated = encryptObjectStringsInPlace(obj, objKey);
    if (updated !== obj) {
      pdfDoc.context.assign(ref, updated);
    }
  }

  const encryptDict = pdfDoc.context.obj({
    Filter: PDFName.of("Standard"),
    V: PDFNumber.of(2),
    R: PDFNumber.of(3),
    Length: PDFNumber.of(128),
    P: PDFNumber.of(permissions),
    O: PDFHexString.of(bytesToHex(ownerEntry)),
    U: PDFHexString.of(bytesToHex(userEntry)),
  });
  const encryptRef = pdfDoc.context.register(encryptDict);
  pdfDoc.context.trailerInfo.Encrypt = encryptRef;

  const idHex = PDFHexString.of(bytesToHex(docId));
  const idArray = PDFArray.withContext(pdfDoc.context);
  idArray.push(idHex);
  idArray.push(idHex);
  pdfDoc.context.trailerInfo.ID = idArray;

  const outBytes = await pdfDoc.save({ useObjectStreams: false });
  const blob = new Blob([outBytes], { type: "application/pdf" });
  return {
    bytes: outBytes,
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: formatKB(blob.size),
    pageCount: pdfDoc.getPageCount(),
  };
}
