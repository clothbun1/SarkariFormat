/**
 * CloudConvert-inspired 100% Client-Side Universal File Conversion Engine.
 * Supports Image, Document, Office (DOCX/XLSX/PPTX), Data (CSV/JSON/TSV/HTML),
 * Audio (to lossless PCM WAV), and ZIP Archive packaging/extraction locally.
 */

import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import {
  buildDocxBlob,
  buildXlsxBlob,
  extractDocxLines,
  extractPptxSlides,
  extractXlsxRows,
  renderStructuredContentToPdfBlob,
} from "./officeDocs";
import {
  convertPdfToExcelFiles,
  convertPdfToPptxFile,
  extractPdfTextAndSummary,
} from "./pdfAdvancedTools";
import { convertPdfToJpgs, convertPdfToPngs } from "./pdfTools";
import { loadImage } from "./imageProcessor";

export const CONVERTER_TARGET_GROUPS = {
  image: ["jpg", "png", "webp", "bmp", "ico", "svg", "pdf"],
  document: ["pdf", "docx", "txt", "html"],
  pdf: ["docx", "xlsx", "pptx", "jpg", "png", "txt", "html"],
  spreadsheet: ["xlsx", "csv", "tsv", "json", "html", "pdf"],
  audio: ["wav"],
  archive: ["extract-zip"],
};

export const ALL_SOURCE_CATEGORIES = [
  {
    id: "image",
    label: "Images",
    accept: "image/*,.jpg,.jpeg,.png,.webp,.bmp,.svg,.gif,.ico",
    exts: ["jpg", "jpeg", "png", "webp", "bmp", "svg", "gif", "ico"],
  },
  {
    id: "pdf",
    label: "PDF",
    accept: ".pdf,application/pdf",
    exts: ["pdf"],
  },
  {
    id: "document",
    label: "Word / Text",
    accept: ".docx,.txt,.md,.html,.htm",
    exts: ["docx", "txt", "md", "html", "htm"],
  },
  {
    id: "spreadsheet",
    label: "Excel / Data",
    accept: ".xlsx,.csv,.tsv,.json",
    exts: ["xlsx", "csv", "tsv", "json"],
  },
  {
    id: "audio",
    label: "Audio",
    accept: "audio/*,.mp3,.wav,.ogg,.m4a,.webm,.flac,.aac",
    exts: ["mp3", "wav", "ogg", "m4a", "webm", "flac", "aac"],
  },
  {
    id: "archive",
    label: "Archives (.zip)",
    accept: ".zip,application/zip",
    exts: ["zip"],
  },
];

export function detectExtension(filename = "") {
  return (String(filename).split(".").pop() || "").toLowerCase();
}

export function getAllowedTargetsForExt(ext = "") {
  const lower = ext.toLowerCase();
  if (lower === "pdf") return CONVERTER_TARGET_GROUPS.pdf;
  if (["jpg", "jpeg", "png", "webp", "bmp", "svg", "gif", "ico"].includes(lower)) {
    return CONVERTER_TARGET_GROUPS.image.filter((t) => t !== (lower === "jpeg" ? "jpg" : lower));
  }
  if (["xlsx", "csv", "tsv", "json"].includes(lower)) {
    return CONVERTER_TARGET_GROUPS.spreadsheet.filter((t) => t !== lower);
  }
  if (["docx", "pptx", "txt", "md", "html", "htm"].includes(lower)) {
    return CONVERTER_TARGET_GROUPS.document.filter((t) => t !== lower);
  }
  if (["mp3", "wav", "ogg", "m4a", "webm", "flac", "aac"].includes(lower)) {
    return CONVERTER_TARGET_GROUPS.audio;
  }
  if (lower === "zip") {
    return CONVERTER_TARGET_GROUPS.archive;
  }
  return ["zip"];
}

function encodePngInIco(pngBytes, width = 64, height = 64) {
  const header = new ArrayBuffer(22);
  const view = new DataView(header);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // 1 = ICO
  view.setUint16(4, 1, true); // 1 image
  view.setUint8(6, width >= 256 ? 0 : width);
  view.setUint8(7, height >= 256 ? 0 : height);
  view.setUint8(8, 0);
  view.setUint8(9, 0);
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, pngBytes.byteLength, true);
  view.setUint32(18, 22, true);

  const out = new Uint8Array(22 + pngBytes.byteLength);
  out.set(new Uint8Array(header), 0);
  out.set(new Uint8Array(pngBytes), 22);
  return new Blob([out], { type: "image/x-icon" });
}

function encodeAudioBufferToWavBlob(audioBuffer) {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const dataSize = length * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset, s) => {
    for (let i = 0; i < s.length; i += 1) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numChannels }, (_, c) =>
    audioBuffer.getChannelData(c)
  );
  let offset = 44;
  for (let i = 0; i < length; i += 1) {
    for (let c = 0; c < numChannels; c += 1) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true
      );
      offset += 2;
    }
  }
  return new Blob([buffer], { type: "audio/wav" });
}

function parseDelimited(text = "", delimiter = ",") {
  return String(text)
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .map((line) => line.split(delimiter).map((cell) => cell.replace(/^"|"$/g, "").trim()));
}

function rowsToDelimited(rows = [], delimiter = ",") {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? "");
          return /[",\t\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
        })
        .join(delimiter)
    )
    .join("\r\n");
}

function rowsToHtmlTable(rows = [], title = "Converted Data") {
  const trs = rows
    .map(
      (r, idx) =>
        `<tr>${r
          .map((c) => {
            const tag = idx === 0 ? "th" : "td";
            return `<${tag}>${String(c ?? "")
              .replaceAll("&", "&amp;")
              .replaceAll("<", "&lt;")}</${tag}>`;
          })
          .join("")}</tr>`
    )
    .join("\n");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:system-ui,sans-serif;padding:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #d6d3d1;padding:8px;text-align:left}th{background:#fff1f2}</style></head><body><h1>${title}</h1><table>${trs}</table></body></html>`;
}

function rowsToJsonObjects(rows = []) {
  if (rows.length < 2) return rows;
  const headers = rows[0].map((h, i) => String(h || `col_${i + 1}`));
  return rows.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = row[i] ?? "";
    });
    return obj;
  });
}

function jsonToRows(jsonText) {
  const parsed = JSON.parse(jsonText);
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  if (arr.length === 0) return [];
  if (typeof arr[0] !== "object" || arr[0] === null) {
    return [["Value"], ...arr.map((v) => [String(v)])];
  }
  const keys = Array.from(new Set(arr.flatMap((item) => Object.keys(item || {}))));
  return [keys, ...arr.map((item) => keys.map((k) => item?.[k] ?? ""))];
}

function markdownToSimpleHtml(md = "", title = "Document") {
  const lines = String(md).split(/\r?\n/);
  const body = lines
    .map((line) => {
      if (line.startsWith("### ")) return `<h3>${line.slice(4)}</h3>`;
      if (line.startsWith("## ")) return `<h2>${line.slice(3)}</h2>`;
      if (line.startsWith("# ")) return `<h1>${line.slice(2)}</h1>`;
      if (line.startsWith("- ") || line.startsWith("* ")) return `<li>${line.slice(2)}</li>`;
      return line.trim() ? `<p>${line}</p>` : "<br/>";
    })
    .join("\n");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:system-ui,sans-serif;max-width:820px;margin:32px auto;line-height:1.6;padding:0 16px}</style></head><body>${body}</body></html>`;
}

/**
 * Converts a single uploaded File into the requested target format locally in browser.
 * Returns array of { name, blob, url, sizeKB }.
 */
export async function convertSingleFile(file, targetFormat, options = {}) {
  const ext = detectExtension(file.name);
  const base = file.name.replace(/\.[^.]+$/, "") || "converted";
  const target = String(targetFormat || "").toLowerCase();
  const quality = Math.max(0.2, Math.min(1, Number(options.quality || 0.9)));
  const maxDim = Number(options.maxWidth || 0);

  // 1. Image conversions
  if (["jpg", "jpeg", "png", "webp", "bmp", "svg", "gif", "ico"].includes(ext)) {
    if (target === "pdf") {
      const img = await loadImage(file);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 1000;
      canvas.height = img.naturalHeight || 1000;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const jpgBlob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
      const pdfDoc = await PDFDocument.create();
      const embedded = await pdfDoc.embedJpg(await jpgBlob.arrayBuffer());
      const page = pdfDoc.addPage([embedded.width, embedded.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
      const blob = new Blob([await pdfDoc.save()], { type: "application/pdf" });
      return [{ name: `${base}.pdf`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }

    const img = await loadImage(file);
    let w = img.naturalWidth || 800;
    let h = img.naturalHeight || 800;
    if (target === "ico") {
      w = 64;
      h = 64;
    } else if (maxDim > 0 && w > maxDim) {
      h = Math.max(1, Math.round((h * maxDim) / w));
      w = maxDim;
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (target === "jpg" || target === "bmp") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);

    if (target === "svg") {
      const pngDataUrl = canvas.toDataURL("image/png");
      const svgText = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image href="${pngDataUrl}" width="${w}" height="${h}"/></svg>`;
      const blob = new Blob([svgText], { type: "image/svg+xml" });
      return [{ name: `${base}.svg`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }

    if (target === "ico") {
      const pngBlob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      const icoBlob = encodePngInIco(await pngBlob.arrayBuffer(), w, h);
      return [{ name: `${base}.ico`, blob: icoBlob, url: URL.createObjectURL(icoBlob), sizeKB: Number((icoBlob.size / 1024).toFixed(1)) }];
    }

    const mimeMap = {
      jpg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      bmp: "image/bmp",
    };
    const mime = mimeMap[target] || "image/png";
    const outBlob = await new Promise((r) => canvas.toBlob(r, mime, quality));
    return [{ name: `${base}.${target}`, blob: outBlob, url: URL.createObjectURL(outBlob), sizeKB: Number((outBlob.size / 1024).toFixed(1)) }];
  }

  // 2. PDF conversions
  if (ext === "pdf") {
    if (target === "docx") {
      const res = await extractPdfTextAndSummary(file);
      const paras = res.pages.flatMap((p) => [`Page ${p.pageNumber}`, ...p.lines]);
      const blob = await buildDocxBlob(paras, base);
      return [{ name: `${base}.docx`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "xlsx") {
      const res = await convertPdfToExcelFiles(file);
      return [{ name: `${base}.xlsx`, blob: res.xlsxBlob, url: res.xlsxUrl, sizeKB: res.xlsxKB }];
    }
    if (target === "pptx") {
      const res = await convertPdfToPptxFile(file);
      return [{ name: `${base}.pptx`, blob: res.blob, url: res.url, sizeKB: res.sizeKB }];
    }
    if (target === "txt" || target === "html") {
      const res = await extractPdfTextAndSummary(file);
      const content =
        target === "html"
          ? markdownToSimpleHtml(res.fullText, base)
          : res.fullText || "(No selectable text)";
      const blob = new Blob([content], {
        type: target === "html" ? "text/html;charset=utf-8" : "text/plain;charset=utf-8",
      });
      return [{ name: `${base}.${target}`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "jpg") {
      const res = await convertPdfToJpgs(file, { dpi: 200, noCap: true });
      if (res.zipBlob && res.pages.length > 1) {
        return [{ name: `${base}-jpgs.zip`, blob: res.zipBlob, url: res.zipUrl, sizeKB: res.zipKB }];
      }
      return res.pages.map((p) => ({ name: `${base}-p${p.pageNumber}.jpg`, blob: p.blob, url: p.url, sizeKB: p.sizeKB }));
    }
    if (target === "png") {
      const res = await convertPdfToPngs(file, { dpi: 200 });
      if (res.zipBlob && res.pages.length > 1) {
        return [{ name: `${base}-pngs.zip`, blob: res.zipBlob, url: res.zipUrl, sizeKB: res.zipKB }];
      }
      return res.pages.map((p) => ({ name: `${base}-p${p.pageNumber}.png`, blob: p.blob, url: p.url, sizeKB: p.sizeKB }));
    }
  }

  // 3. Office & Text documents
  if (["docx", "pptx", "txt", "md", "html", "htm"].includes(ext)) {
    let lines = [];
    let sections = [];
    if (ext === "docx") {
      const extracted = await extractDocxLines(await file.arrayBuffer());
      lines = extracted.paragraphs;
      sections = [{ heading: base, lines }];
    } else if (ext === "pptx") {
      const slides = await extractPptxSlides(await file.arrayBuffer());
      lines = slides.flatMap((s) => [`Slide ${s.slideNumber}: ${s.title}`, ...s.lines]);
      sections = slides.map((s) => ({
        heading: `Slide ${s.slideNumber}: ${s.title}`,
        lines: s.lines,
        pageBreakBefore: s.slideNumber > 1,
      }));
    } else {
      const text = await file.text();
      if (ext === "html" || ext === "htm") {
        const doc = new DOMParser().parseFromString(text, "text/html");
        const plain = doc.body?.innerText || doc.body?.textContent || text;
        lines = plain.split(/\r?\n/);
      } else {
        lines = text.split(/\r?\n/);
      }
      sections = [{ heading: base, lines }];
    }

    if (target === "pdf") {
      const blob = await renderStructuredContentToPdfBlob({
        title: base,
        sections,
        landscape: ext === "pptx",
      });
      return [{ name: `${base}.pdf`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "docx") {
      const blob = await buildDocxBlob(lines, base);
      return [{ name: `${base}.docx`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "html") {
      const htmlText =
        ext === "md"
          ? markdownToSimpleHtml(lines.join("\n"), base)
          : markdownToSimpleHtml(lines.join("\n\n"), base);
      const blob = new Blob([htmlText], { type: "text/html;charset=utf-8" });
      return [{ name: `${base}.html`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    const txtBlob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    return [{ name: `${base}.txt`, blob: txtBlob, url: URL.createObjectURL(txtBlob), sizeKB: Number((txtBlob.size / 1024).toFixed(1)) }];
  }

  // 4. Spreadsheets & structured data (XLSX, CSV, TSV, JSON)
  if (["xlsx", "csv", "tsv", "json"].includes(ext)) {
    let rows = [];
    if (ext === "xlsx") {
      const sheets = await extractXlsxRows(await file.arrayBuffer());
      rows = sheets[0]?.rows || [];
    } else if (ext === "csv") {
      rows = parseDelimited(await file.text(), ",");
    } else if (ext === "tsv") {
      rows = parseDelimited(await file.text(), "\t");
    } else if (ext === "json") {
      rows = jsonToRows(await file.text());
    }

    if (target === "xlsx") {
      const blob = await buildXlsxBlob([{ name: "Sheet1", rows }]);
      return [{ name: `${base}.xlsx`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "csv" || target === "tsv") {
      const delim = target === "tsv" ? "\t" : ",";
      const blob = new Blob([rowsToDelimited(rows, delim)], {
        type: "text/csv;charset=utf-8",
      });
      return [{ name: `${base}.${target}`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "json") {
      const jsonStr = JSON.stringify(rowsToJsonObjects(rows), null, 2);
      const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
      return [{ name: `${base}.json`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "html") {
      const blob = new Blob([rowsToHtmlTable(rows, base)], {
        type: "text/html;charset=utf-8",
      });
      return [{ name: `${base}.html`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
    if (target === "pdf") {
      const blob = await renderStructuredContentToPdfBlob({
        title: base,
        sections: [{ heading: "Table Data", rows }],
        landscape: true,
      });
      return [{ name: `${base}.pdf`, blob, url: URL.createObjectURL(blob), sizeKB: Number((blob.size / 1024).toFixed(1)) }];
    }
  }

  // 5. Audio -> PCM WAV via Web Audio API
  if (["mp3", "wav", "ogg", "m4a", "webm", "flac", "aac"].includes(ext) && target === "wav") {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error("Web Audio API is unavailable in this browser.");
    }
    const ctx = new AudioCtx();
    try {
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      const wavBlob = encodeAudioBufferToWavBlob(decoded);
      return [{ name: `${base}.wav`, blob: wavBlob, url: URL.createObjectURL(wavBlob), sizeKB: Number((wavBlob.size / 1024).toFixed(1)) }];
    } finally {
      await ctx.close?.();
    }
  }

  // 6. ZIP archive extraction
  if (ext === "zip" && target === "extract-zip") {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const extracted = [];
    for (const [entryName, zipObj] of Object.entries(zip.files)) {
      if (zipObj.dir) continue;
      const blob = await zipObj.async("blob");
      extracted.push({
        name: entryName.split("/").pop() || entryName,
        blob,
        url: URL.createObjectURL(blob),
        sizeKB: Number((blob.size / 1024).toFixed(1)),
      });
    }
    if (!extracted.length) {
      throw new Error("This ZIP archive is empty.");
    }
    return extracted;
  }

  throw new Error(`Conversion from .${ext} to .${target} is not supported locally.`);
}
