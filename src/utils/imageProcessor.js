/**
 * 100% Client-Side HTML5 Canvas & JPEG Processing Utilities for SarkariFormat.
 * No image data ever leaves the browser.
 */

import {
  cleanSignatureBackground,
  cleanThumbBiometricBackground,
} from "./signatureCleaner";

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Extracts the cropped region (supporting 0/90/180/270 rotation) onto a white-backed canvas.
 */
function extractCroppedCanvas(image, cropPixels, rotation = 0) {
  const srcCanvas = document.createElement("canvas");
  const ctx = srcCanvas.getContext("2d");

  const safeW = Math.max(1, Math.round(cropPixels.width));
  const safeH = Math.max(1, Math.round(cropPixels.height));
  srcCanvas.width = safeW;
  srcCanvas.height = safeH;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, safeW, safeH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (!rotation || rotation % 360 === 0) {
    ctx.drawImage(
      image,
      cropPixels.x,
      cropPixels.y,
      cropPixels.width,
      cropPixels.height,
      0,
      0,
      safeW,
      safeH
    );
    return srcCanvas;
  }

  // Rotate full image onto intermediate canvas first so cropPixels align with rotated frame
  const rotRad = (rotation * Math.PI) / 180;
  const bBoxW = Math.round(
    Math.abs(Math.cos(rotRad) * image.width) +
      Math.abs(Math.sin(rotRad) * image.height)
  );
  const bBoxH = Math.round(
    Math.abs(Math.sin(rotRad) * image.width) +
      Math.abs(Math.cos(rotRad) * image.height)
  );

  const rotCanvas = document.createElement("canvas");
  rotCanvas.width = bBoxW;
  rotCanvas.height = bBoxH;
  const rCtx = rotCanvas.getContext("2d");
  rCtx.fillStyle = "#ffffff";
  rCtx.fillRect(0, 0, bBoxW, bBoxH);
  rCtx.translate(bBoxW / 2, bBoxH / 2);
  rCtx.rotate(rotRad);
  rCtx.drawImage(image, -image.width / 2, -image.height / 2);

  ctx.drawImage(
    rotCanvas,
    cropPixels.x,
    cropPixels.y,
    cropPixels.width,
    cropPixels.height,
    0,
    0,
    safeW,
    safeH
  );

  return srcCanvas;
}

/**
 * Computes the height of the Name & Date footer strip when enabled.
 */
export function getNameDateStripHeight(targetHeightPx) {
  return Math.max(36, Math.round(targetHeightPx * 0.17));
}

/**
 * Overlays a digital black slate across the chest region with uppercase Name and Date of Photo in white chalk lettering (IAF Agniveervayu / Navy).
 */
function drawChalkSlateOverlay(ctx, widthPx, heightPx, { candidateName, photoDate }) {
  const marginX = Math.max(12, Math.round(widthPx * 0.085));
  const bottomPad = Math.max(10, Math.round(heightPx * 0.04));
  const slateW = Math.max(60, widthPx - marginX * 2);
  const slateH = Math.max(46, Math.round(heightPx * 0.27));
  const slateX = marginX;
  const slateY = Math.max(0, heightPx - slateH - bottomPad);

  // Matte black slate body with subtle wood/plastic slate bezel
  ctx.save();
  ctx.fillStyle = "#16181c";
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = Math.max(2, Math.round(widthPx * 0.01));
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(slateX, slateY, slateW, slateH, 5);
  } else {
    ctx.rect(slateX, slateY, slateW, slateH);
  }
  ctx.fill();
  ctx.stroke();

  // Inner subtle chalk-frame guideline
  const inset = Math.max(3, Math.round(slateH * 0.06));
  ctx.strokeStyle = "rgba(248, 250, 252, 0.32)";
  ctx.lineWidth = 1;
  ctx.strokeRect(
    slateX + inset,
    slateY + inset,
    slateW - inset * 2,
    slateH - inset * 2
  );

  // White chalk lettering (uppercase)
  const nameText = (candidateName || "CANDIDATE NAME").trim().toUpperCase();
  const dateText = (photoDate || "DOP: DD-MM-YYYY").trim().toUpperCase();
  const maxTextW = Math.max(24, slateW - inset * 4 - 8);

  ctx.fillStyle = "#f8fafc";
  ctx.shadowColor = "rgba(255, 255, 255, 0.35)";
  ctx.shadowBlur = 1.2;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  let nameFontSize = Math.max(11, Math.round(slateH * 0.25));
  const chalkFontStack = "'Trebuchet MS', 'Comic Sans MS', Arial, sans-serif";
  ctx.font = `700 ${nameFontSize}px ${chalkFontStack}`;
  while (nameFontSize > 8 && ctx.measureText(nameText).width > maxTextW) {
    nameFontSize -= 1;
    ctx.font = `700 ${nameFontSize}px ${chalkFontStack}`;
  }

  let dateFontSize = Math.max(10, Math.round(slateH * 0.21));
  ctx.font = `700 ${dateFontSize}px ${chalkFontStack}`;
  while (dateFontSize > 8 && ctx.measureText(dateText).width > maxTextW) {
    dateFontSize -= 1;
    ctx.font = `700 ${dateFontSize}px ${chalkFontStack}`;
  }

  // Draw name on upper line and DOP on lower line
  ctx.font = `700 ${nameFontSize}px ${chalkFontStack}`;
  ctx.fillText(nameText, widthPx / 2, slateY + Math.round(slateH * 0.37));

  ctx.font = `700 ${dateFontSize}px ${chalkFontStack}`;
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(dateText, widthPx / 2, slateY + Math.round(slateH * 0.7));
  ctx.restore();
}

/**
 * Renders the final target canvas (exact widthPx × heightPx) with optional
 * UPSC Triple Signature stacking, Name & Date strip, or IAF Digital Chalk Slate.
 */
export function renderTargetCanvas({
  image,
  cropPixels,
  rotation = 0,
  widthPx,
  heightPx,
  tripleSignStack = false,
  nameDate = null,
  chalkSlate = null,
  cleanSignature = null,
}) {
  let croppedCanvas = extractCroppedCanvas(image, cropPixels, rotation);

  if (cleanSignature?.enabled) {
    // Cap working canvas before pixel pass so large phone photos process in <10ms
    const maxWorkSide = Math.max(900, Math.max(widthPx, heightPx) * 2);
    if (
      croppedCanvas.width > maxWorkSide ||
      croppedCanvas.height > maxWorkSide
    ) {
      const s = maxWorkSide / Math.max(croppedCanvas.width, croppedCanvas.height);
      const scaled = document.createElement("canvas");
      scaled.width = Math.max(1, Math.round(croppedCanvas.width * s));
      scaled.height = Math.max(1, Math.round(croppedCanvas.height * s));
      const sCtx = scaled.getContext("2d");
      sCtx.fillStyle = "#ffffff";
      sCtx.fillRect(0, 0, scaled.width, scaled.height);
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = "high";
      sCtx.drawImage(croppedCanvas, 0, 0, scaled.width, scaled.height);
      croppedCanvas = scaled;
    }

    if (cleanSignature.mode === "thumb") {
      cleanThumbBiometricBackground(
        croppedCanvas,
        cleanSignature.ridgeSensitivity ?? 50
      );
    } else {
      cleanSignatureBackground(
        croppedCanvas,
        cleanSignature.threshold ?? 0.72,
        cleanSignature.contrast ?? 1.3
      );
    }
  }

  const outCanvas = document.createElement("canvas");
  outCanvas.width = widthPx;
  outCanvas.height = heightPx;
  const ctx = outCanvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, widthPx, heightPx);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (tripleSignStack) {
    // Stack the cropped single signature 3 times vertically on a clean white canvas
    const marginX = Math.max(12, Math.round(widthPx * 0.06));
    const marginY = Math.max(12, Math.round(heightPx * 0.05));
    const gapY = Math.max(10, Math.round(heightPx * 0.04));
    const slotW = Math.max(1, widthPx - marginX * 2);
    const slotH = Math.max(1, (heightPx - marginY * 2 - gapY * 2) / 3);

    const scale = Math.min(
      slotW / croppedCanvas.width,
      slotH / croppedCanvas.height
    );
    const drawW = croppedCanvas.width * scale;
    const drawH = croppedCanvas.height * scale;
    const drawX = marginX + (slotW - drawW) / 2;

    for (let i = 0; i < 3; i += 1) {
      const slotTop = marginY + i * (slotH + gapY);
      const drawY = slotTop + (slotH - drawH) / 2;
      ctx.drawImage(croppedCanvas, drawX, drawY, drawW, drawH);
    }

    return outCanvas;
  }

  if (nameDate?.enabled) {
    const stripHeight = getNameDateStripHeight(heightPx);
    const photoAreaHeight = Math.max(1, heightPx - stripHeight);

    // Draw photo into upper area
    ctx.drawImage(croppedCanvas, 0, 0, widthPx, photoAreaHeight);

    // Draw crisp white footer strip
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, photoAreaHeight, widthPx, stripHeight);

    // Subtle divider line separating photo and text strip
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, photoAreaHeight, widthPx, 1);

    const nameText = (nameDate.candidateName || "CANDIDATE NAME")
      .trim()
      .toUpperCase();
    const dateText = (nameDate.photoDate || "").trim();
    const maxTextWidth = Math.max(20, widthPx - 16);

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Fit name font size cleanly inside strip
    let nameFontSize = Math.max(10, Math.round(stripHeight * 0.34));
    ctx.font = `700 ${nameFontSize}px Arial, Helvetica, sans-serif`;
    while (
      nameFontSize > 8 &&
      ctx.measureText(nameText).width > maxTextWidth
    ) {
      nameFontSize -= 1;
      ctx.font = `700 ${nameFontSize}px Arial, Helvetica, sans-serif`;
    }

    if (dateText) {
      const nameY = photoAreaHeight + Math.round(stripHeight * 0.34);
      const dateY = photoAreaHeight + Math.round(stripHeight * 0.72);
      ctx.fillText(nameText, widthPx / 2, nameY);

      let dateFontSize = Math.max(9, Math.round(stripHeight * 0.28));
      ctx.font = `600 ${dateFontSize}px Arial, Helvetica, sans-serif`;
      while (
        dateFontSize > 8 &&
        ctx.measureText(dateText).width > maxTextWidth
      ) {
        dateFontSize -= 1;
        ctx.font = `600 ${dateFontSize}px Arial, Helvetica, sans-serif`;
      }
      ctx.fillText(dateText, widthPx / 2, dateY);
    } else {
      ctx.fillText(nameText, widthPx / 2, photoAreaHeight + stripHeight / 2);
    }

    return outCanvas;
  }

  // Standard single photo/signature/thumb/declaration draw (+ optional Digital Chalk Slate)
  ctx.drawImage(croppedCanvas, 0, 0, widthPx, heightPx);
  if (chalkSlate?.enabled) {
    drawChalkSlateOverlay(ctx, widthPx, heightPx, chalkSlate);
  }
  return outCanvas;
}

function canvasToJpegBytes(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error("Canvas failed to encode JPEG."));
          return;
        }
        const buffer = await blob.arrayBuffer();
        resolve(new Uint8Array(buffer));
      },
      "image/jpeg",
      quality
    );
  });
}

/**
 * Sets or inserts JFIF APP0 DPI density bytes in a JPEG byte array.
 */
function injectJpegDpi(bytes, dpi) {
  const safeDpi = Math.max(72, Math.min(1200, Math.round(Number(dpi) || 200)));
  const hi = (safeDpi >> 8) & 0xff;
  const lo = safeDpi & 0xff;

  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return bytes;
  }

  // Check for existing APP0 JFIF segment at offset 2
  if (
    bytes.length >= 18 &&
    bytes[2] === 0xff &&
    bytes[3] === 0xe0 &&
    bytes[6] === 0x4a && // J
    bytes[7] === 0x46 && // F
    bytes[8] === 0x49 && // I
    bytes[9] === 0x46 && // F
    bytes[10] === 0x00
  ) {
    const out = new Uint8Array(bytes);
    out[13] = 0x01; // units = dots per inch
    out[14] = hi;
    out[15] = lo;
    out[16] = hi;
    out[17] = lo;
    return out;
  }

  // Otherwise insert a valid 18-byte JFIF APP0 header immediately after SOI
  const app0 = new Uint8Array([
    0xff,
    0xe0,
    0x00,
    0x10,
    0x4a,
    0x46,
    0x49,
    0x46,
    0x00,
    0x01,
    0x01,
    0x01,
    hi,
    lo,
    hi,
    lo,
    0x00,
    0x00,
  ]);
  const out = new Uint8Array(bytes.length + app0.length);
  out.set(bytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(bytes.subarray(2), 2 + app0.length);
  return out;
}

/**
 * Finds insertion offset immediately after SOI + APP0 (if present).
 */
function getMetadataInsertOffset(bytes) {
  if (bytes.length >= 6 && bytes[2] === 0xff && bytes[3] === 0xe0) {
    const segLen = (bytes[4] << 8) | bytes[5];
    if (2 + 2 + segLen < bytes.length) {
      return 2 + 2 + segLen;
    }
  }
  return 2;
}

/**
 * Pads a valid JPEG using standard JPEG COM (0xFF 0xFE) comment segments
 * so file size meets strict portal minimum KB floors without altering pixel dimensions.
 */
function padJpegToTargetBytes(bytes, desiredTotalBytes) {
  let diff = desiredTotalBytes - bytes.length;
  if (diff < 4) return bytes;

  const segments = [];
  const fillPattern = "SarkariFormat-Local-Metadata-Padding ";
  const patternBytes = new TextEncoder().encode(fillPattern);

  while (diff >= 4) {
    // Max payload per JPEG COM segment is 65533 bytes (total segment = 65537)
    const maxPayload = 65533;
    let payloadLen = Math.min(maxPayload, diff - 4);
    // Avoid leaving an un-fillable 1..3 byte remainder on multi-segment pads
    if (diff - (payloadLen + 4) > 0 && diff - (payloadLen + 4) < 4) {
      payloadLen = Math.max(0, payloadLen - 4);
    }

    const segLenField = payloadLen + 2;
    const seg = new Uint8Array(4 + payloadLen);
    seg[0] = 0xff;
    seg[1] = 0xfe; // COM marker
    seg[2] = (segLenField >> 8) & 0xff;
    seg[3] = segLenField & 0xff;

    for (let i = 0; i < payloadLen; i += 1) {
      seg[4 + i] = patternBytes[i % patternBytes.length];
    }

    segments.push(seg);
    diff -= seg.length;
  }

  const insertAt = getMetadataInsertOffset(bytes);
  const addedLen = segments.reduce((sum, s) => sum + s.length, 0);
  const out = new Uint8Array(bytes.length + addedLen);
  out.set(bytes.subarray(0, insertAt), 0);

  let cursor = insertAt;
  for (const seg of segments) {
    out.set(seg, cursor);
    cursor += seg.length;
  }
  out.set(bytes.subarray(insertAt), cursor);
  return out;
}

/**
 * Compresses the rendered canvas to JPEG, targeting targetKB strictly within [minKB, maxKB].
 */
export async function compressCanvasToSpec(
  canvas,
  { dpi = 200, minKB, maxKB, targetKB, strictMinFloor = false }
) {
  const safeMinKB = Math.max(1, Number(minKB) || 10);
  const safeMaxKB = Math.max(safeMinKB, Number(maxKB) || 100);
  const safeTargetKB = Math.min(
    safeMaxKB,
    Math.max(safeMinKB, Number(targetKB) || Math.round((safeMinKB + safeMaxKB) / 2))
  );

  const minBytes = Math.ceil(safeMinKB * 1024);
  const maxBytes = Math.floor(safeMaxKB * 1024);
  const targetBytes = Math.round(safeTargetKB * 1024);

  // 1. Check high quality first (0.95 -> 0.99) when respecting strict minKB floor
  let bytesAt95 = injectJpegDpi(await canvasToJpegBytes(canvas, 0.95), dpi);
  let bytesAt99 =
    bytesAt95.length < minBytes
      ? injectJpegDpi(await canvasToJpegBytes(canvas, 0.99), dpi)
      : bytesAt95;

  if (bytesAt99.length < minBytes) {
    // Below minimum KB even at q=0.99: pad safely inside [minKB, maxKB] targeting minKB + 5 KB (or targetKB)
    const desired = Math.min(
      maxBytes,
      Math.max(minBytes + Math.min(5120, Math.round((maxBytes - minBytes) / 2)), targetBytes)
    );
    const padded = padJpegToTargetBytes(bytesAt99, desired);
    const blob = new Blob([padded], { type: "image/jpeg" });
    const sizeKB = Number((blob.size / 1024).toFixed(1));
    const status =
      blob.size < minBytes ? "too_low" : blob.size > maxBytes ? "too_large" : "safe";
    return {
      blob,
      sizeBytes: blob.size,
      sizeKB,
      quality: 0.99,
      wasPadded: true,
      status,
      isValid: status === "safe",
    };
  }

  // 2. Binary search JPEG quality [0.05, 0.99] targeting targetBytes
  let low = 0.05;
  let high = 0.99;
  let bestInRange =
    bytesAt99.length <= maxBytes ? { bytes: bytesAt99, quality: 0.99 } : null;
  let smallestAttempt = { bytes: bytesAt99, quality: 0.99 };
  let largestUnderMax =
    bytesAt99.length <= maxBytes ? { bytes: bytesAt99, quality: 0.99 } : null;

  for (let i = 0; i < 10; i += 1) {
    const mid = Number(((low + high) / 2).toFixed(3));
    const candidate = injectJpegDpi(
      await canvasToJpegBytes(canvas, mid),
      dpi
    );

    if (candidate.length < smallestAttempt.bytes.length) {
      smallestAttempt = { bytes: candidate, quality: mid };
    }

    if (candidate.length <= maxBytes) {
      if (
        !largestUnderMax ||
        candidate.length > largestUnderMax.bytes.length
      ) {
        largestUnderMax = { bytes: candidate, quality: mid };
      }

      if (candidate.length >= minBytes) {
        if (
          !bestInRange ||
          Math.abs(candidate.length - targetBytes) <
            Math.abs(bestInRange.bytes.length - targetBytes)
        ) {
          bestInRange = { bytes: candidate, quality: mid };
        }
      }
    }

    if (candidate.length < targetBytes) {
      low = mid;
    } else {
      high = mid;
    }
  }

  let finalBytes;
  let finalQuality;
  let wasPadded = false;

  if (bestInRange) {
    finalBytes = bestInRange.bytes;
    finalQuality = bestInRange.quality;
  } else if (largestUnderMax) {
    // Quantization step skipped across minBytes; pad largestUnderMax to targetBytes
    const desired = Math.min(
      maxBytes,
      Math.max(minBytes + 256, targetBytes)
    );
    finalBytes = padJpegToTargetBytes(largestUnderMax.bytes, desired);
    finalQuality = largestUnderMax.quality;
    wasPadded = finalBytes.length !== largestUnderMax.bytes.length;
  } else {
    // Even q=0.05 exceeded maxBytes; try q=0.01 as last resort
    const minQBytes = injectJpegDpi(
      await canvasToJpegBytes(canvas, 0.01),
      dpi
    );
    if (minQBytes.length < smallestAttempt.bytes.length) {
      finalBytes = minQBytes;
      finalQuality = 0.01;
    } else {
      finalBytes = smallestAttempt.bytes;
      finalQuality = smallestAttempt.quality;
    }
  }

  // Strict minimum KB floor enforcement (critical for RRB 30-70 KB, IBPS, etc.)
  if ((strictMinFloor || safeMinKB >= 20) && finalBytes.length < minBytes && minBytes <= maxBytes) {
    const floorDesired = Math.min(
      maxBytes,
      Math.max(minBytes + 512, targetBytes)
    );
    const floored = padJpegToTargetBytes(finalBytes, floorDesired);
    if (floored.length <= maxBytes && floored.length >= minBytes) {
      finalBytes = floored;
      wasPadded = true;
    }
  }

  const blob = new Blob([finalBytes], { type: "image/jpeg" });
  const sizeKB = Number((blob.size / 1024).toFixed(1));
  const status =
    blob.size < minBytes ? "too_low" : blob.size > maxBytes ? "too_large" : "safe";
  return {
    blob,
    sizeBytes: blob.size,
    sizeKB,
    quality: finalQuality,
    wasPadded,
    status,
    isValid: status === "safe",
  };
}
