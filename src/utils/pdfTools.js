/**
 * 100% Client-Side PDF Utilities powered by pdfjs-dist (local worker) & pdf-lib.
 * All rendering, decrypting, merging, and compression occur locally in the browser.
 */

import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { PDFDocument, degrees } from "pdf-lib";
import JSZip from "jszip";
import { compressCanvasToSpec, loadImage } from "./imageProcessor";
import {
  MAX_PDF_PAGES,
  MAX_UPLOAD_BYTES,
  hasPdfMagicBytes,
} from "./fileValidation";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// Standard A4 dimensions in PDF points (210 x 297 mm)
const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;

export function yieldToUi() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export function formatKB(bytes) {
  return Number((bytes / 1024).toFixed(1));
}

/**
 * Enhances scanned document readability in grayscale (white paper, crisp ink).
 */
function applyGrayscaleDocumentEnhance(canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    // Push bright paper closer to pure white while darkening text ink
    let enhanced = (lum - 140) * 1.38 + 150;
    if (enhanced > 242) enhanced = 255;
    else if (enhanced < 0) enhanced = 0;
    data[i] = enhanced;
    data[i + 1] = enhanced;
    data[i + 2] = enhanced;
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Renders every page of a PDF Uint8Array into white-backed offscreen canvases.
 * Supports password-protected PDFs natively via pdfjs-dist.
 */
async function renderPdfPagesToCanvases({
  bytes,
  password,
  baseScale = 1.65,
  maxSidePx = 1650,
  grayscaleEnhance = false,
  onProgress,
}) {
  // Always copy bytes so pdf.js worker transfer never detaches caller's buffer
  const dataCopy = new Uint8Array(bytes);
  if (dataCopy.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("PDF exceeds the 25 MB limit.");
  }
  if (!hasPdfMagicBytes(dataCopy)) {
    throw new Error("Selected file does not have a valid PDF header.");
  }
  const loadingTask = pdfjsLib.getDocument({
    data: dataCopy,
    password: password || undefined,
  });

  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    if (err?.name === "PasswordException") {
      if (err.code === 2) {
        throw new Error(
          "Incorrect PDF password. Please check and try again."
        );
      }
      throw new Error(
        "This PDF is password-protected. Please enter its password to unlock."
      );
    }
    throw err;
  }

  const canvases = [];
  try {
    const numPages = pdf.numPages;
    if (numPages > MAX_PDF_PAGES) {
      throw new Error(
        `PDF has ${numPages} pages (max ${MAX_PDF_PAGES} pages supported locally). Split it first.`
      );
    }
    for (let pageNum = 1; pageNum <= numPages; pageNum += 1) {
      if (onProgress) {
        onProgress({
          stage: "rendering",
          percent: Math.round((pageNum / numPages) * 45),
          message: `Rendering page ${pageNum} of ${numPages} locally...`,
        });
      }

      const page = await pdf.getPage(pageNum);
      const vpBase = page.getViewport({ scale: 1 });
      const longestSide = Math.max(vpBase.width, vpBase.height) || 842;
      const cappedScale = Math.min(baseScale, maxSidePx / longestSide);
      const viewport = page.getViewport({ scale: Math.max(0.5, cappedScale) });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      if (grayscaleEnhance) {
        applyGrayscaleDocumentEnhance(canvas);
      }

      page.cleanup?.();
      canvases.push(canvas);
      await yieldToUi();
    }
    return canvases;
  } finally {
    await pdf?.cleanup?.();
    await loadingTask.destroy();
  }
}

function canvasToJpgBytes(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error("Failed to encode page to JPEG."));
          return;
        }
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      "image/jpeg",
      quality
    );
  });
}

function downscaleCanvas(sourceCanvas, scaleFactor) {
  if (scaleFactor >= 0.99) return sourceCanvas;
  const w = Math.max(160, Math.round(sourceCanvas.width * scaleFactor));
  const h = Math.max(160, Math.round(sourceCanvas.height * scaleFactor));
  const tmp = document.createElement("canvas");
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  return tmp;
}

/**
 * Rebuilds canvases onto A4 PDF pages at a given resolution factor and JPEG quality.
 */
async function assembleA4Pdf(canvases, { scaleFactor, quality, marginPt = 10 }) {
  const pdfDoc = await PDFDocument.create();

  for (const srcCanvas of canvases) {
    const scaled = downscaleCanvas(srcCanvas, scaleFactor);
    const jpgBytes = await canvasToJpgBytes(scaled, quality);
    const jpgImage = await pdfDoc.embedJpg(jpgBytes);

    const isLandscape = scaled.width > scaled.height;
    const pageW = isLandscape ? A4_HEIGHT_PT : A4_WIDTH_PT;
    const pageH = isLandscape ? A4_WIDTH_PT : A4_HEIGHT_PT;
    const page = pdfDoc.addPage([pageW, pageH]);

    const availW = pageW - marginPt * 2;
    const availH = pageH - marginPt * 2;
    const fitScale = Math.min(availW / scaled.width, availH / scaled.height);
    const drawW = scaled.width * fitScale;
    const drawH = scaled.height * fitScale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    page.drawImage(jpgImage, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  return pdfDoc.save({ useObjectStreams: true });
}

/**
 * Iteratively scales resolution and JPEG quality to hit maxKB (and optional minKB/targetKB).
 */
async function buildCompressedA4Pdf({
  canvases,
  maxKB = null,
  minKB = 0,
  targetKB = null,
  marginPt = 10,
  onProgress,
  progressStart = 45,
}) {
  if (!maxKB) {
    if (onProgress) {
      onProgress({
        stage: "building",
        percent: 85,
        message: "Assembling high-clarity A4 PDF...",
      });
    }
    const bytes = await assembleA4Pdf(canvases, {
      scaleFactor: 1.0,
      quality: 0.88,
      marginPt,
    });
    await yieldToUi();
    return {
      bytes,
      sizeKB: formatKB(bytes.length),
      hitTarget: true,
      pageCount: canvases.length,
    };
  }

  const maxBytes = Math.floor(maxKB * 1024);
  const minBytes = Math.ceil((minKB || 0) * 1024);
  const desiredBytes = targetKB
    ? Math.round(targetKB * 1024)
    : Math.round(maxBytes * 0.86);

  const scaleTiers = [1.0, 0.78, 0.62, 0.48, 0.36, 0.27];
  let bestValid = null;
  let smallestOverall = null;
  let stepCounter = 0;

  for (let t = 0; t < scaleTiers.length; t += 1) {
    const scaleFactor = scaleTiers[t];
    let low = 0.16;
    let high = 0.88;

    // First probe mid-high quality for this tier
    const probeQ = t === 0 ? 0.78 : 0.68;
    const probeBytes = await assembleA4Pdf(canvases, {
      scaleFactor,
      quality: probeQ,
      marginPt,
    });
    stepCounter += 1;

    if (!smallestOverall || probeBytes.length < smallestOverall.length) {
      smallestOverall = probeBytes;
    }

    if (onProgress) {
      onProgress({
        stage: "compressing",
        percent: Math.min(95, progressStart + stepCounter * 4),
        message: `Optimizing size (${formatKB(probeBytes.length)} KB vs ${maxKB} KB cap)...`,
      });
    }
    await yieldToUi();

    if (probeBytes.length <= maxBytes && probeBytes.length >= minBytes) {
      bestValid = probeBytes;
      // If we are already reasonably close to desiredBytes or no minKB floor, refine upward slightly
      if (probeBytes.length >= desiredBytes * 0.82 && probeQ >= 0.7) {
        break;
      }
      low = probeQ;
    } else if (probeBytes.length < minBytes) {
      bestValid = probeBytes;
      low = probeQ;
    } else {
      high = probeQ;
    }

    // Check minimum quality at this tier before binary searching; skip tier if even 0.16 > maxBytes
    const floorBytes = await assembleA4Pdf(canvases, {
      scaleFactor,
      quality: low,
      marginPt,
    });
    stepCounter += 1;

    if (!smallestOverall || floorBytes.length < smallestOverall.length) {
      smallestOverall = floorBytes;
    }

    if (floorBytes.length > maxBytes) {
      // Need smaller pixel resolution tier
      if (onProgress) {
        onProgress({
          stage: "compressing",
          percent: Math.min(95, progressStart + stepCounter * 4),
          message: `Scaling page resolution to fit under ${maxKB} KB...`,
        });
      }
      await yieldToUi();
      continue;
    }

    if (!bestValid || (floorBytes.length <= maxBytes && floorBytes.length > bestValid.length)) {
      bestValid = floorBytes;
    }

    // Binary search quality inside this resolution tier (4 steps)
    for (let iter = 0; iter < 4; iter += 1) {
      const mid = Number(((low + high) / 2).toFixed(2));
      const candidate = await assembleA4Pdf(canvases, {
        scaleFactor,
        quality: mid,
        marginPt,
      });
      stepCounter += 1;

      if (!smallestOverall || candidate.length < smallestOverall.length) {
        smallestOverall = candidate;
      }

      if (candidate.length <= maxBytes) {
        if (
          !bestValid ||
          (candidate.length >= minBytes &&
            (bestValid.length < minBytes ||
              Math.abs(candidate.length - desiredBytes) <
                Math.abs(bestValid.length - desiredBytes))) ||
          (candidate.length < minBytes && candidate.length > bestValid.length)
        ) {
          bestValid = candidate;
        }
        low = mid;
      } else {
        high = mid;
      }

      if (onProgress) {
        onProgress({
          stage: "compressing",
          percent: Math.min(96, progressStart + stepCounter * 4),
          message: `Fine-tuning quality (${formatKB(candidate.length)} KB)...`,
        });
      }
      await yieldToUi();
    }

    if (bestValid && bestValid.length <= maxBytes) {
      break;
    }
  }

  const finalBytes = bestValid || smallestOverall;
  const hitTarget =
    finalBytes.length <= maxBytes &&
    (!minKB || finalBytes.length >= minBytes);

  return {
    bytes: finalBytes,
    sizeKB: formatKB(finalBytes.length),
    hitTarget,
    pageCount: canvases.length,
  };
}

/**
 * 1. Compress PDF
 */
export async function compressPdfFile(
  file,
  { maxKB, minKB = 0, targetKB = null, grayscaleEnhance = false, onProgress }
) {
  const buf = await file.arrayBuffer();
  const originalKB = formatKB(buf.byteLength);
  const canvases = await renderPdfPagesToCanvases({
    bytes: new Uint8Array(buf),
    grayscaleEnhance,
    onProgress,
  });

  const result = await buildCompressedA4Pdf({
    canvases,
    maxKB,
    minKB,
    targetKB,
    marginPt: 8,
    onProgress,
  });

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "Compression complete!" });
  }

  const blob = new Blob([result.bytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    originalKB,
    compressedKB: result.sizeKB,
    pageCount: result.pageCount,
    hitTarget: result.hitTarget,
  };
}

/**
 * 2. JPG / Images to Compressed A4 PDF
 */
export async function imagesToCompressedPdf(
  imageItems,
  { maxKB, minKB = 0, targetKB = null, grayscaleEnhance = false, onProgress }
) {
  const canvases = [];
  const total = imageItems.length;

  for (let i = 0; i < total; i += 1) {
    if (onProgress) {
      onProgress({
        stage: "rendering",
        percent: Math.round(((i + 1) / total) * 40),
        message: `Preparing image ${i + 1} of ${total}...`,
      });
    }
    const img = await loadImage(imageItems[i].url);
    const maxDim = 1650;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (grayscaleEnhance) {
      applyGrayscaleDocumentEnhance(canvas);
    }

    canvases.push(canvas);
    await yieldToUi();
  }

  const result = await buildCompressedA4Pdf({
    canvases,
    maxKB,
    minKB,
    targetKB,
    marginPt: 16,
    onProgress,
    progressStart: 42,
  });

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "PDF ready!" });
  }

  const blob = new Blob([result.bytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    compressedKB: result.sizeKB,
    pageCount: result.pageCount,
    hitTarget: result.hitTarget,
  };
}

/**
 * 3. Merge PDFs (lossless copyPages + optional post-merge compression)
 */
export async function mergePdfFiles(
  pdfItems,
  { maxKB = null, minKB = 0, targetKB = null, grayscaleEnhance = false, onProgress }
) {
  const mergedPdf = await PDFDocument.create();
  let totalOriginalBytes = 0;

  for (let i = 0; i < pdfItems.length; i += 1) {
    const item = pdfItems[i];
    if (onProgress) {
      onProgress({
        stage: "merging",
        percent: Math.round(((i + 1) / pdfItems.length) * (maxKB ? 35 : 85)),
        message: `Merging file ${i + 1} of ${pdfItems.length} (${item.name})...`,
      });
    }

    const buf = await item.file.arrayBuffer();
    totalOriginalBytes += buf.byteLength;

    let srcDoc;
    try {
      srcDoc = await PDFDocument.load(buf);
    } catch {
      throw new Error(
        `"${item.name}" appears password-protected or corrupted. Unlock it first using the Unlock PDF tab.`
      );
    }

    const copiedPages = await mergedPdf.copyPages(
      srcDoc,
      srcDoc.getPageIndices()
    );
    copiedPages.forEach((p) => mergedPdf.addPage(p));
    await yieldToUi();
  }

  const mergedBytes = await mergedPdf.save({ useObjectStreams: true });
  const originalKB = formatKB(totalOriginalBytes);

  if (!maxKB) {
    if (onProgress) {
      onProgress({ stage: "done", percent: 100, message: "Merge complete!" });
    }
    const blob = new Blob([mergedBytes], { type: "application/pdf" });
    return {
      blob,
      url: URL.createObjectURL(blob),
      originalKB,
      compressedKB: formatKB(mergedBytes.length),
      pageCount: mergedPdf.getPageCount(),
      hitTarget: true,
    };
  }

  const canvases = await renderPdfPagesToCanvases({
    bytes: new Uint8Array(mergedBytes),
    grayscaleEnhance,
    onProgress: (info) => {
      if (onProgress) {
        onProgress({
          ...info,
          percent: 35 + Math.round(info.percent * 0.6),
        });
      }
    },
  });

  const compressed = await buildCompressedA4Pdf({
    canvases,
    maxKB,
    minKB,
    targetKB,
    marginPt: 8,
    onProgress,
    progressStart: 62,
  });

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "Merged & compressed!" });
  }

  const blob = new Blob([compressed.bytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    originalKB,
    compressedKB: compressed.sizeKB,
    pageCount: compressed.pageCount,
    hitTarget: compressed.hitTarget,
  };
}

/**
 * 4. PDF to JPG (per-page JPG export with optional KB range & DPI)
 */
export async function convertPdfToJpgs(
  file,
  { dpi = 200, minKB = 20, maxKB = 200, targetKB = 120, noCap = false, onProgress }
) {
  const buf = await file.arrayBuffer();
  const scaleFromDpi = dpi / 72;
  const canvases = await renderPdfPagesToCanvases({
    bytes: new Uint8Array(buf),
    baseScale: scaleFromDpi,
    maxSidePx: dpi >= 280 ? 2500 : 1800,
    onProgress,
  });

  const pages = [];
  for (let i = 0; i < canvases.length; i += 1) {
    const canvas = canvases[i];
    if (onProgress) {
      onProgress({
        stage: "encoding",
        percent: 50 + Math.round(((i + 1) / canvases.length) * 48),
        message: `Encoding page ${i + 1} of ${canvases.length} to JPG...`,
      });
    }

    let finalResult;
    if (noCap) {
      const jpgBytes = await canvasToJpgBytes(canvas, 0.92);
      const blob = new Blob([jpgBytes], { type: "image/jpeg" });
      finalResult = {
        blob,
        sizeKB: formatKB(blob.size),
        isValid: true,
      };
    } else {
      finalResult = await compressCanvasToSpec(canvas, {
        dpi,
        minKB,
        maxKB,
        targetKB,
      });
    }

    pages.push({
      pageNumber: i + 1,
      widthPx: canvas.width,
      heightPx: canvas.height,
      sizeKB: finalResult.sizeKB,
      isValid: finalResult.isValid,
      url: URL.createObjectURL(finalResult.blob),
      filename: `${file.name.replace(/\.pdf$/i, "")}-page-${i + 1}.jpg`,
    });

    await yieldToUi();
  }

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "All pages converted!" });
  }

  return pages;
}

/**
 * 5. Unlock PDF (decrypt password-protected e-Aadhaar / e-PAN via pdfjs-dist and rebuild password-free)
 */
export async function unlockPdfFile(
  file,
  { password, maxKB = null, minKB = 0, targetKB = null, grayscaleEnhance = false, onProgress }
) {
  const buf = await file.arrayBuffer();
  const originalKB = formatKB(buf.byteLength);

  const canvases = await renderPdfPagesToCanvases({
    bytes: new Uint8Array(buf),
    password,
    baseScale: maxKB ? 1.65 : 2.0,
    maxSidePx: maxKB ? 1650 : 2100,
    grayscaleEnhance,
    onProgress,
  });

  const result = await buildCompressedA4Pdf({
    canvases,
    maxKB,
    minKB,
    targetKB,
    marginPt: 6,
    onProgress,
  });

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "PDF unlocked locally!" });
  }

  const blob = new Blob([result.bytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    originalKB,
    outputKB: result.sizeKB,
    pageCount: result.pageCount,
    hitTarget: result.hitTarget,
  };
}

/**
 * Helper: Packages multiple Blobs/Uint8Arrays into a local ZIP download via jszip.
 */
export async function createZipArchive(entries) {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.filename, entry.data);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: formatKB(blob.size),
  };
}

/**
 * Shared Helper: Renders page thumbnails (data URLs) for Split / Organize / Rotate / Crop.
 */
export async function renderPdfThumbnails(
  file,
  { maxSidePx = 300, onProgress } = {}
) {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("PDF exceeds the 25 MB limit.");
  }
  if (!hasPdfMagicBytes(bytes)) {
    throw new Error("Selected file does not have a valid PDF header.");
  }
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(bytes),
  });

  let pdf;
  try {
    pdf = await loadingTask.promise;
    const numPages = pdf.numPages;
    if (numPages > MAX_PDF_PAGES) {
      throw new Error(
        `PDF has ${numPages} pages (max ${MAX_PDF_PAGES} pages supported locally).`
      );
    }
    const thumbnails = [];

    for (let pageNum = 1; pageNum <= numPages; pageNum += 1) {
      if (onProgress) {
        onProgress({
          stage: "thumbnails",
          percent: Math.round((pageNum / numPages) * 100),
          message: `Rendering preview ${pageNum} of ${numPages}...`,
        });
      }

      const page = await pdf.getPage(pageNum);
      const vp1 = page.getViewport({ scale: 1 });
      const longest = Math.max(vp1.width, vp1.height) || 842;
      const scale = Math.min(1.2, maxSidePx / longest);
      const viewport = page.getViewport({ scale: Math.max(0.2, scale) });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
      page.cleanup?.();

      thumbnails.push({
        pageNumber: pageNum,
        index: pageNum - 1,
        dataUrl,
        width: canvas.width,
        height: canvas.height,
      });

      await yieldToUi();
    }

    return { numPages, bytes, thumbnails };
  } catch (err) {
    if (err?.name === "PasswordException") {
      throw new Error(
        "This PDF is password-protected. Unlock it first using the Unlock PDF tab."
      );
    }
    throw err;
  } finally {
    await pdf?.cleanup?.();
    await loadingTask.destroy();
  }
}

/**
 * Helper: Renders a single upright PDF page preview at higher resolution for Crop PDF.
 */
export async function renderSinglePdfPagePreview(
  bytes,
  pageNumber,
  { maxSidePx = 900 } = {}
) {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(bytes),
  });
  let pdf;
  try {
    pdf = await loadingTask.promise;
    const page = await pdf.getPage(pageNumber);
    const vp1 = page.getViewport({ scale: 1 });
    const longest = Math.max(vp1.width, vp1.height) || 842;
    const scale = Math.min(2.2, maxSidePx / longest);
    const viewport = page.getViewport({ scale: Math.max(0.5, scale) });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    page.cleanup?.();

    return {
      dataUrl,
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    await pdf?.cleanup?.();
    await loadingTask.destroy();
  }
}

/**
 * Parses custom page range strings like "1-2, 3, 4-5" against totalPages.
 */
export function parseSplitRanges(rangeInput, totalPages) {
  const raw = (rangeInput || "").trim();
  if (!raw) {
    return { groups: [], error: "Enter at least one page or range (e.g. 1-2, 3)." };
  }

  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return { groups: [], error: "Enter valid comma-separated page ranges." };
  }

  const groups = [];
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const p = Number(part);
      if (p < 1 || p > totalPages) {
        return {
          groups: [],
          error: `Page ${p} is out of range (PDF has ${totalPages} pages).`,
        };
      }
      groups.push({ label: `Page ${p}`, slug: `page-${p}`, pageIndices: [p - 1] });
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(part)) {
      const [, startStr, endStr] = part.match(/^(\d+)\s*-\s*(\d+)$/);
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end > totalPages || start > end) {
        return {
          groups: [],
          error: `Invalid range "${part}" (must be between 1 and ${totalPages}).`,
        };
      }
      const indices = [];
      for (let p = start; p <= end; p += 1) indices.push(p - 1);
      groups.push({
        label: `Pages ${start}–${end}`,
        slug: `pages-${start}-${end}`,
        pageIndices: indices,
      });
    } else {
      return {
        groups: [],
        error: `Invalid syntax "${part}". Use formats like "1-2, 3, 4-5".`,
      };
    }
  }

  return { groups, error: null };
}

/**
 * 6. Split PDF (by custom range groups or every page) + optional exam KB cap + ZIP.
 */
export async function splitPdfDocument(
  bytes,
  baseFilename,
  { groups, maxKB = null, onProgress }
) {
  const srcDoc = await PDFDocument.load(bytes);
  const cleanName = baseFilename.replace(/\.pdf$/i, "");
  const outputs = [];

  for (let i = 0; i < groups.length; i += 1) {
    const grp = groups[i];
    if (onProgress) {
      onProgress({
        stage: "splitting",
        percent: Math.round(((i + 0.5) / groups.length) * 90),
        message: `Creating ${grp.label} (${i + 1} of ${groups.length})...`,
      });
    }

    const subDoc = await PDFDocument.create();
    const copied = await subDoc.copyPages(srcDoc, grp.pageIndices);
    copied.forEach((p) => subDoc.addPage(p));
    let subBytes = await subDoc.save({ useObjectStreams: true });
    let hitTarget = true;

    if (maxKB) {
      const canvases = await renderPdfPagesToCanvases({
        bytes: new Uint8Array(subBytes),
        grayscaleEnhance: maxKB <= 100,
      });
      const compressed = await buildCompressedA4Pdf({
        canvases,
        maxKB,
        targetKB: Math.round(maxKB * 0.88),
        marginPt: 8,
      });
      subBytes = compressed.bytes;
      hitTarget = compressed.hitTarget;
    }

    const blob = new Blob([subBytes], { type: "application/pdf" });
    outputs.push({
      id: `${i}-${grp.slug}`,
      label: grp.label,
      filename: `${cleanName}-${grp.slug}.pdf`,
      pageCount: grp.pageIndices.length,
      sizeKB: formatKB(blob.size),
      hitTarget,
      blob,
      url: URL.createObjectURL(blob),
    });

    await yieldToUi();
  }

  const zip = await createZipArchive(
    outputs.map((o) => ({ filename: o.filename, data: o.blob }))
  );

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "Split complete!" });
  }

  return {
    items: outputs,
    zipUrl: zip.url,
    zipSizeKB: zip.sizeKB,
    zipFilename: `${cleanName}-split-pdfs.zip`,
  };
}

/**
 * 7. Organize / Delete / Extract Pages + optional compression cap.
 */
export async function exportOrganizedPdf(
  bytes,
  { pageIndices, maxKB = null, onProgress }
) {
  if (!pageIndices || pageIndices.length === 0) {
    throw new Error("Select or keep at least 1 page to export.");
  }

  if (onProgress) {
    onProgress({
      stage: "organizing",
      percent: maxKB ? 25 : 70,
      message: `Assembling ${pageIndices.length} selected page(s)...`,
    });
  }

  const srcDoc = await PDFDocument.load(bytes);
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, pageIndices);
  copied.forEach((p) => outDoc.addPage(p));
  const rawBytes = await outDoc.save({ useObjectStreams: true });
  await yieldToUi();

  if (!maxKB) {
    if (onProgress) {
      onProgress({ stage: "done", percent: 100, message: "PDF ready!" });
    }
    const blob = new Blob([rawBytes], { type: "application/pdf" });
    return {
      blob,
      url: URL.createObjectURL(blob),
      sizeKB: formatKB(blob.size),
      pageCount: pageIndices.length,
      hitTarget: true,
    };
  }

  const canvases = await renderPdfPagesToCanvases({
    bytes: new Uint8Array(rawBytes),
    grayscaleEnhance: maxKB <= 100,
    onProgress: (info) => {
      if (onProgress) {
        onProgress({
          ...info,
          percent: 30 + Math.round(info.percent * 0.65),
        });
      }
    },
  });

  const compressed = await buildCompressedA4Pdf({
    canvases,
    maxKB,
    targetKB: Math.round(maxKB * 0.88),
    marginPt: 8,
    onProgress,
    progressStart: 60,
  });

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "Organized & compressed!" });
  }

  const blob = new Blob([compressed.bytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: compressed.sizeKB,
    pageCount: compressed.pageCount,
    hitTarget: compressed.hitTarget,
  };
}

/**
 * 8. Rotate PDF losslessly via pdf-lib page.setRotation().
 */
export async function rotatePdfDocument(bytes, { deltaRotations, onProgress }) {
  if (onProgress) {
    onProgress({
      stage: "rotating",
      percent: 50,
      message: "Updating PDF page orientations losslessly...",
    });
  }

  const pdfDoc = await PDFDocument.load(bytes);
  const pages = pdfDoc.getPages();

  pages.forEach((page, idx) => {
    const delta = deltaRotations[idx] || 0;
    if (delta !== 0) {
      const current = page.getRotation().angle || 0;
      const nextAngle = ((current + delta) % 360 + 360) % 360;
      page.setRotation(degrees(nextAngle));
    }
  });

  const saved = await pdfDoc.save({ useObjectStreams: true });
  await yieldToUi();

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "Rotation saved!" });
  }

  const blob = new Blob([saved], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: formatKB(blob.size),
    pageCount: pages.length,
  };
}

/**
 * Converts normalized visual crop { left, top, right, bottom } in [0..1]
 * into unrotated pdf-lib CropBox { x, y, width, height }.
 */
export function visualCropToPdfCropBox(box, rotationAngle, cropRect) {
  const { x: bx, y: by, width: bw, height: bh } = box;
  const angle = ((rotationAngle % 360) + 360) % 360;

  let uMinX;
  let uMaxX;
  let uMinY;
  let uMaxY;

  if (angle === 90) {
    uMinX = cropRect.top;
    uMaxX = cropRect.bottom;
    uMinY = cropRect.left;
    uMaxY = cropRect.right;
  } else if (angle === 180) {
    uMinX = 1 - cropRect.right;
    uMaxX = 1 - cropRect.left;
    uMinY = cropRect.top;
    uMaxY = cropRect.bottom;
  } else if (angle === 270) {
    uMinX = 1 - cropRect.bottom;
    uMaxX = 1 - cropRect.top;
    uMinY = 1 - cropRect.right;
    uMaxY = 1 - cropRect.left;
  } else {
    uMinX = cropRect.left;
    uMaxX = cropRect.right;
    uMinY = 1 - cropRect.bottom;
    uMaxY = 1 - cropRect.top;
  }

  return {
    x: bx + uMinX * bw,
    y: by + uMinY * bh,
    width: Math.max(10, (uMaxX - uMinX) * bw),
    height: Math.max(10, (uMaxY - uMinY) * bh),
  };
}

/**
 * 9. Crop PDF via pdf-lib setCropBox() + optional auto-compression (100KB / 300KB).
 */
export async function cropPdfDocument(
  bytes,
  { cropByPage, applyToAll, activeCrop, maxKB = null, onProgress }
) {
  if (onProgress) {
    onProgress({
      stage: "cropping",
      percent: maxKB ? 25 : 70,
      message: "Applying crop boxes locally...",
    });
  }

  const pdfDoc = await PDFDocument.load(bytes);
  const pages = pdfDoc.getPages();

  pages.forEach((page, idx) => {
    const rect = applyToAll ? activeCrop : cropByPage[idx];
    if (!rect) return;
    const baseBox = page.getCropBox() || page.getMediaBox();
    const rot = page.getRotation().angle || 0;
    const nextBox = visualCropToPdfCropBox(baseBox, rot, rect);
    page.setCropBox(nextBox.x, nextBox.y, nextBox.width, nextBox.height);
    page.setMediaBox(nextBox.x, nextBox.y, nextBox.width, nextBox.height);
  });

  const croppedBytes = await pdfDoc.save({ useObjectStreams: true });
  await yieldToUi();

  if (!maxKB) {
    if (onProgress) {
      onProgress({ stage: "done", percent: 100, message: "Crop applied!" });
    }
    const blob = new Blob([croppedBytes], { type: "application/pdf" });
    return {
      blob,
      url: URL.createObjectURL(blob),
      sizeKB: formatKB(blob.size),
      pageCount: pages.length,
      hitTarget: true,
    };
  }

  const canvases = await renderPdfPagesToCanvases({
    bytes: new Uint8Array(croppedBytes),
    grayscaleEnhance: maxKB <= 100,
    onProgress: (info) => {
      if (onProgress) {
        onProgress({
          ...info,
          percent: 30 + Math.round(info.percent * 0.65),
        });
      }
    },
  });

  const compressed = await buildCompressedA4Pdf({
    canvases,
    maxKB,
    targetKB: Math.round(maxKB * 0.88),
    marginPt: 8,
    onProgress,
    progressStart: 60,
  });

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "Cropped & compressed!" });
  }

  const blob = new Blob([compressed.bytes], { type: "application/pdf" });
  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: compressed.sizeKB,
    pageCount: compressed.pageCount,
    hitTarget: compressed.hitTarget,
  };
}

/**
 * 10. PDF to Lossless PNG (150 / 200 / 300 DPI) + ZIP export.
 */
export async function convertPdfToPngs(file, { dpi = 200, onProgress }) {
  const buf = await file.arrayBuffer();
  const scaleFromDpi = dpi / 72;
  const canvases = await renderPdfPagesToCanvases({
    bytes: new Uint8Array(buf),
    baseScale: scaleFromDpi,
    maxSidePx: dpi >= 280 ? 2600 : 2000,
    onProgress,
  });

  const cleanName = file.name.replace(/\.pdf$/i, "");
  const pages = [];

  for (let i = 0; i < canvases.length; i += 1) {
    const canvas = canvases[i];
    if (onProgress) {
      onProgress({
        stage: "encoding",
        percent: 50 + Math.round(((i + 1) / canvases.length) * 40),
        message: `Encoding page ${i + 1} of ${canvases.length} to lossless PNG...`,
      });
    }

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("PNG encoding failed."))),
        "image/png"
      );
    });

    pages.push({
      pageNumber: i + 1,
      widthPx: canvas.width,
      heightPx: canvas.height,
      sizeKB: formatKB(blob.size),
      blob,
      url: URL.createObjectURL(blob),
      filename: `${cleanName}-page-${i + 1}.png`,
    });

    await yieldToUi();
  }

  if (onProgress) {
    onProgress({
      stage: "zipping",
      percent: 94,
      message: "Creating ZIP archive locally...",
    });
  }

  const zip = await createZipArchive(
    pages.map((p) => ({ filename: p.filename, data: p.blob }))
  );

  if (onProgress) {
    onProgress({ stage: "done", percent: 100, message: "PNGs ready!" });
  }

  return {
    pages,
    zipUrl: zip.url,
    zipSizeKB: zip.sizeKB,
    zipFilename: `${cleanName}-png-${dpi}dpi.zip`,
  };
}
