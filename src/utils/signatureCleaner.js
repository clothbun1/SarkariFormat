/**
 * 100% Client-Side Signature Background Cleaner.
 * Strips shadows, yellow lighting, and notebook lines into pure white (#FFFFFF)
 * while enhancing faint blue/black ballpoint pen strokes.
 */

/**
 * Samples canvas luminance to estimate an optimal background cutoff threshold
 * in [0.50, 0.86] for shadowed or unevenly lit phone photos.
 */
export function estimateOptimalThreshold(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) return 0.72;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, w, h).data;
  const totalPixels = w * h;
  const step = Math.max(1, Math.floor(totalPixels / 8000));

  const histogram = new Uint32Array(256);
  let sampled = 0;

  for (let p = 0; p < totalPixels; p += step) {
    const idx = p * 4;
    const lum = Math.round(
      0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
    );
    histogram[Math.max(0, Math.min(255, lum))] += 1;
    sampled += 1;
  }

  if (sampled === 0) return 0.72;

  // ~80-90% of a signature scan is paper/shadow; find the 25th percentile luminance
  // which captures the darker shadowed paper edge while staying above ink strokes.
  const targetRank = Math.floor(sampled * 0.25);
  let cumulative = 0;
  let p25 = 185;
  for (let i = 0; i < 256; i += 1) {
    cumulative += histogram[i];
    if (cumulative >= targetRank) {
      p25 = i;
      break;
    }
  }

  const estimated = (p25 * 0.9) / 255;
  return Number(Math.max(0.5, Math.min(0.86, estimated)).toFixed(2));
}

/**
 * Applies perceptual luminance desaturation, dynamic thresholding to #FFFFFF,
 * and ink contrast enhancement directly onto the given canvas.
 */
export function cleanSignatureBackground(
  canvas,
  threshold = 0.72,
  contrast = 1.3
) {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) return canvas;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const cutoff = Math.max(15, Math.min(250, threshold * 255));
  const inkGain = 255 / Math.max(1, contrast * 1.45);

  for (let i = 0; i < data.length; i += 4) {
    // Step A: Perceptual luminance desaturation
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

    // Step B: Dynamic thresholding & shadow removal
    if (lum > cutoff) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = 255;
    } else {
      const ratio = lum / cutoff;
      const enhanced = Math.max(
        0,
        Math.min(240, Math.round(Math.pow(ratio, contrast) * inkGain))
      );
      data[i] = enhanced;
      data[i + 1] = enhanced;
      data[i + 2] = enhanced;
      data[i + 3] = 255;
    }
  }

  // Step C: Put processed pixel data back onto canvas
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}
