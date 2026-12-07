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

/**
 * Biometric Thumb / Finger Impression Cleaner (Adaptive Local Luminance Guard).
 * Whitens uneven paper shadows into #FFFFFF while preserving soft blue/black
 * fingerprint ridge gradients (L < 140) without collapsing whorls into blotches.
 */
export function cleanThumbBiometricBackground(canvas, ridgeSensitivity = 50) {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) return canvas;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Step 1: Build integral luminance image (width+1) x (height+1) for O(1) local sampling
  const stride = w + 1;
  const integral = new Float64Array(stride * (h + 1));
  const lumPlane = new Float32Array(w * h);

  for (let y = 0; y < h; y += 1) {
    let rowSum = 0;
    const rowOff = y * w;
    const intRowOff = (y + 1) * stride;
    const prevIntRowOff = y * stride;

    for (let x = 0; x < w; x += 1) {
      const idx = (rowOff + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      lumPlane[rowOff + x] = lum;
      rowSum += lum;
      integral[intRowOff + (x + 1)] = integral[prevIntRowOff + (x + 1)] + rowSum;
    }
  }

  // Adaptive local neighborhood radius (~14px scaled cleanly to image size)
  const radius = Math.max(8, Math.min(20, Math.round(Math.min(w, h) * 0.06)));
  const sens = Math.max(10, Math.min(100, Number(ridgeSensitivity) || 50));
  // Higher sensitivity keeps lighter ridges intact; lower sensitivity whitens more aggressively
  const localDelta = 26 - ((sens - 10) / 90) * 20; // maps 10..100 -> 26..6

  for (let y = 0; y < h; y += 1) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);

    for (let x = 0; x < w; x += 1) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);

      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)] -
        integral[y0 * stride + (x1 + 1)] -
        integral[(y1 + 1) * stride + x0] +
        integral[y0 * stride + x0];
      const localBg = sum / area;

      const p = y * w + x;
      const lum = lumPlane[p];
      const idx = p * 4;

      // Preserve biometric ridge dynamics (L < 140 or distinctly darker than local paper)
      const isPaper = lum > 140 && lum >= localBg - localDelta;

      if (isPaper) {
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = 255;
      } else {
        // Gentle non-destructive ridge preservation keeping ink hue & tonal smoothness
        const ridgeRatio = Math.max(0.15, Math.min(1, lum / Math.max(145, localBg)));
        const blendFactor = 0.85 + 0.15 * ridgeRatio;
        data[idx] = Math.max(0, Math.min(235, Math.round(data[idx] * blendFactor)));
        data[idx + 1] = Math.max(0, Math.min(235, Math.round(data[idx + 1] * blendFactor)));
        data[idx + 2] = Math.max(0, Math.min(235, Math.round(data[idx + 2] * blendFactor)));
        data[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}
