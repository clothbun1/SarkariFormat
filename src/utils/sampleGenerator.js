/**
 * Offline synthetic sample generators using HTML5 Canvas.
 * Allows candidates to test cropping, paper whitening, Name/DOP strips,
 * and split comparisons without a physical scan handy (works 100% offline in PWA).
 */

function canvasToFile(canvas, filename) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not generate sample image."));
          return;
        }
        resolve(new File([blob], filename, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92
    );
  });
}

function drawSampleSignatureCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");

  // Warm slightly shadowed paper surface (#EFE7D6 with soft diagonal shadow)
  const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bg.addColorStop(0, "#EFE7D6");
  bg.addColorStop(0.55, "#E7DEC8");
  bg.addColorStop(1, "#D8CEB8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle corner shadow vignette to showcase auto-whitening
  const cornerShadow = ctx.createRadialGradient(
    canvas.width * 0.85,
    canvas.height * 0.2,
    40,
    canvas.width * 0.85,
    canvas.height * 0.2,
    420
  );
  cornerShadow.addColorStop(0, "rgba(120, 108, 92, 0.16)");
  cornerShadow.addColorStop(1, "rgba(120, 108, 92, 0)");
  ctx.fillStyle = cornerShadow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Faint ruled paper baseline
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(60, 224);
  ctx.lineTo(660, 224);
  ctx.stroke();

  // Dark-blue cursive pen signature stroke
  ctx.strokeStyle = "#1E3A8A";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(118, 198);
  ctx.bezierCurveTo(132, 96, 198, 72, 206, 134);
  ctx.bezierCurveTo(212, 178, 146, 176, 150, 210);
  ctx.bezierCurveTo(156, 232, 214, 168, 240, 152);
  ctx.bezierCurveTo(260, 140, 250, 204, 276, 192);
  ctx.bezierCurveTo(304, 180, 312, 128, 326, 120);
  ctx.bezierCurveTo(334, 114, 320, 198, 344, 192);
  ctx.bezierCurveTo(368, 186, 384, 144, 404, 152);
  ctx.bezierCurveTo(422, 160, 412, 198, 438, 186);
  ctx.bezierCurveTo(470, 172, 488, 106, 504, 96);
  ctx.bezierCurveTo(516, 88, 490, 204, 520, 194);
  ctx.bezierCurveTo(552, 182, 578, 150, 620, 166);
  ctx.stroke();

  // Decorative signature underline flourish
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(138, 238);
  ctx.quadraticCurveTo(360, 216, 610, 228);
  ctx.stroke();

  return canvas;
}

function drawSampleThumbCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 460;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bg.addColorStop(0, "#EFE7D6");
  bg.addColorStop(1, "#DED3BC");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Concentric biometric thumb ridges in blue stamp-pad ink
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-0.08);
  ctx.strokeStyle = "rgba(30, 58, 138, 0.88)";
  ctx.lineCap = "round";

  for (let i = 0; i < 12; i += 1) {
    const rx = 20 + i * 10;
    const ry = 32 + i * 13;
    ctx.lineWidth = i % 2 === 0 ? 3.2 : 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 6, rx, ry, 0, 0.25, Math.PI * 1.88);
    ctx.stroke();
  }
  ctx.restore();

  return canvas;
}

function drawSamplePhotoCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 760;
  const ctx = canvas.getContext("2d");

  // Clean light-gray studio backdrop (#E2E8F0 -> #CBD5E1)
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#E2E8F0");
  bg.addColorStop(1, "#CBD5E1");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle studio radial highlight behind shoulders
  const glow = ctx.createRadialGradient(300, 310, 40, 300, 310, 310);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.55)");
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Upper body / collared shirt silhouette
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(88, 760);
  ctx.quadraticCurveTo(108, 540, 232, 500);
  ctx.lineTo(368, 500);
  ctx.quadraticCurveTo(492, 540, 512, 760);
  ctx.closePath();
  ctx.fill();

  // Shirt collar
  ctx.fillStyle = "#F8FAFC";
  ctx.beginPath();
  ctx.moveTo(238, 500);
  ctx.lineTo(300, 576);
  ctx.lineTo(362, 500);
  ctx.lineTo(340, 488);
  ctx.lineTo(300, 544);
  ctx.lineTo(260, 488);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.fillStyle = "#DFB293";
  ctx.fillRect(256, 422, 88, 92);

  // Ears (for passport 80% framing & visibility test)
  ctx.fillStyle = "#D6A382";
  ctx.beginPath();
  ctx.ellipse(196, 312, 16, 30, -0.08, 0, Math.PI * 2);
  ctx.ellipse(404, 312, 16, 30, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Head / Face oval
  ctx.fillStyle = "#E8BDA0";
  ctx.beginPath();
  ctx.ellipse(300, 300, 104, 134, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair cap
  ctx.fillStyle = "#1E293B";
  ctx.beginPath();
  ctx.ellipse(300, 224, 108, 76, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(404, 244, 392, 276);
  ctx.quadraticCurveTo(344, 212, 300, 216);
  ctx.quadraticCurveTo(254, 212, 208, 276);
  ctx.quadraticCurveTo(196, 244, 192, 224);
  ctx.fill();

  // Minimal eyebrows, eyes & neutral expression markers
  ctx.fillStyle = "#1E293B";
  ctx.beginPath();
  ctx.ellipse(258, 296, 9, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(342, 296, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(240, 276);
  ctx.quadraticCurveTo(258, 268, 276, 275);
  ctx.moveTo(324, 275);
  ctx.quadraticCurveTo(342, 268, 360, 276);
  ctx.stroke();

  ctx.strokeStyle = "#9C6B52";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(300, 302);
  ctx.lineTo(295, 344);
  ctx.lineTo(307, 348);
  ctx.moveTo(274, 382);
  ctx.quadraticCurveTo(300, 392, 326, 382);
  ctx.stroke();

  return canvas;
}

export async function createSampleFile(kind = "signature") {
  if (kind === "thumb") {
    return canvasToFile(drawSampleThumbCanvas(), "sample-thumb.jpg");
  }
  if (kind === "photo") {
    return canvasToFile(drawSamplePhotoCanvas(), "sample-photo.jpg");
  }
  return canvasToFile(drawSampleSignatureCanvas(), "sample-signature.jpg");
}
