export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_PDF_PAGES = 100;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/bmp",
  "image/heic",
  "image/heif",
]);

const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp|bmp|heic|heif)$/i;

export function validateImageFile(file, maxBytes = MAX_UPLOAD_BYTES) {
  if (!file) {
    return { valid: false, error: "Please select a valid image file (JPG, PNG, or WebP)." };
  }

  const mime = String(file.type || "").toLowerCase();
  const name = String(file.name || "");

  if (mime === "image/svg+xml" || /\.svg$/i.test(name)) {
    return {
      valid: false,
      error: "SVG files are not supported. Please select a JPG, PNG, or WebP image.",
    };
  }

  if (typeof file.size === "number") {
    if (file.size <= 0) {
      return { valid: false, error: "The selected image file is empty (0 bytes)." };
    }
    if (file.size > maxBytes) {
      const limitMb = Math.round(maxBytes / (1024 * 1024));
      return {
        valid: false,
        error: `Image is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum supported size is ${limitMb} MB.`,
      };
    }
  }

  const hasValidMime = mime ? ALLOWED_IMAGE_MIME_TYPES.has(mime) : false;
  const hasValidExt = ALLOWED_IMAGE_EXT_RE.test(name);
  if (!hasValidMime && !hasValidExt) {
    return { valid: false, error: "Please select a valid image file (JPG, PNG, or WebP)." };
  }

  return { valid: true, error: null };
}

export function validatePdfFile(file, maxBytes = MAX_UPLOAD_BYTES) {
  if (!file) {
    return { valid: false, error: "Please select a valid .pdf file." };
  }

  if (typeof file.size === "number") {
    if (file.size <= 0) {
      return { valid: false, error: "The selected PDF file is empty (0 bytes)." };
    }
    if (file.size > maxBytes) {
      const limitMb = Math.round(maxBytes / (1024 * 1024));
      return {
        valid: false,
        error: `PDF is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum supported size is ${limitMb} MB.`,
      };
    }
  }

  const mime = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  if (!name.endsWith(".pdf") && mime !== "application/pdf") {
    return { valid: false, error: "Please select a valid .pdf file." };
  }

  return { valid: true, error: null };
}

export function hasPdfMagicBytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 5) return false;
  const searchLen = Math.min(bytes.length - 4, 1024);
  for (let i = 0; i <= searchLen; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
}
