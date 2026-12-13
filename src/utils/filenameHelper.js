/**
 * Portal-safe smart filename builder for exam uploads.
 * Sanitizes slashes, parentheses, and spaces into single underscores
 * so legacy government portals never reject the filename.
 */

function sanitizeToken(raw = "") {
  return String(raw)
    .replace(/×/g, "x")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

export function getSmartFilename(preset, width, height, extension = "jpg") {
  const ext = sanitizeToken(extension || "jpg").toLowerCase() || "jpg";
  const w = Math.round(Number(width ?? preset?.widthPx) || 0);
  const h = Math.round(Number(height ?? preset?.heightPx) || 0);
  const dimSuffix = w > 0 && h > 0 ? `_${w}x${h}` : "";

  if (!preset || preset.id === "custom-size") {
    const customRaw = preset?.customFilename?.trim();
    if (customRaw && customRaw !== "custom-resized.jpg") {
      const base = sanitizeToken(customRaw.replace(/\.[a-zA-Z0-9]+$/, ""));
      if (base) return `${base}.${ext}`;
    }
    return `Custom_Resized${dimSuffix}.${ext}`;
  }

  const rawExam =
    String(preset.exam || "")
      .replace(/\s*\([^)]*\)/g, "")
      .trim() || String(preset.exam || "Exam");

  const rawDoc = String(preset.docType || "Document")
    .replace(/\bPhotograph\b/gi, "Photo")
    .replace(/\([^)]*\)/g, "")
    .trim();

  const examPart = sanitizeToken(rawExam) || "Exam";
  const docPart = sanitizeToken(rawDoc) || "Document";

  return `${examPart}_${docPart}${dimSuffix}.${ext}`;
}
