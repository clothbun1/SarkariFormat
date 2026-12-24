import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Keyboard,
  Languages,
  RefreshCw,
  SlidersHorizontal,
  Undo2,
  Upload,
} from "lucide-react";
import { compressCanvasToSpec, loadImage } from "../utils/imageProcessor";
import { cleanSignatureBackground } from "../utils/signatureCleaner";
import { getSmartFilename, formatExportFilename } from "../utils/filenameHelper";
import { createSampleFile } from "../utils/sampleGenerator";
import { validateImageFile } from "../utils/fileValidation";
import {
  QUICK_HINDI_CHARS,
  getTransliterationVariants,
  transliterateText,
  transliterateWord,
} from "../utils/hindiTransliterator";

const TARGET_WIDTH = 350;
const TARGET_HEIGHT = 150;
const UPPER_ZONE_HEIGHT = 105;

export default function UpssscSignatureHelper({ activeSpec }) {
  const fileInputRef = useRef(null);
  const hindiInputRef = useRef(null);
  const prevOutputUrlRef = useRef(null);

  const [sourceUrl, setSourceUrl] = useState(null);
  const [sourceName, setSourceName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  // Hindi Name & Live Auto-Transliteration
  const [autoTranslit, setAutoTranslit] = useState(true);
  const [hindiName, setHindiName] = useState("");
  const [lastConversion, setLastConversion] = useState(null); // { rawWord, convertedWord, variants }
  const [showCharPad, setShowCharPad] = useState(false);

  // Canvas & Processing Controls
  const [cleanBackground, setCleanBackground] = useState(true);
  const [signatureScale, setSignatureScale] = useState(100);
  const [hindiTextSize, setHindiTextSize] = useState(18);
  const [isProcessing, setIsProcessing] = useState(false);
  const [output, setOutput] = useState(null);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (prevOutputUrlRef.current) URL.revokeObjectURL(prevOutputUrlRef.current);
    };
  }, []);

  const handleFile = useCallback(
    (file) => {
      if (!file) return;
      const check = validateImageFile(file);
      if (!check.valid) {
        setUploadError(check.error);
        return;
      }
      setUploadError(null);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      setSourceUrl(URL.createObjectURL(file));
      setSourceName(file.name);
    },
    [sourceUrl]
  );

  const convertAllRomanWords = (textValue) => {
    if (!textValue || !/[a-zA-Z.]/.test(textValue)) return textValue;
    const tokens = textValue.split(/(\s+)/);
    let lastRaw = null;
    let lastConv = null;

    const converted = tokens
      .map((tok) => {
        if (/^\s+$/.test(tok) || !/[a-zA-Z.]/.test(tok)) return tok;
        const dev = transliterateWord(tok);
        if (dev !== tok) {
          lastRaw = tok;
          lastConv = dev;
        }
        return dev;
      })
      .join("");

    if (lastRaw && lastConv) {
      setLastConversion({
        rawWord: lastRaw,
        convertedWord: lastConv,
        variants: getTransliterationVariants(lastRaw),
      });
    }
    return converted;
  };

  const handleHindiNameChange = (e) => {
    const nextVal = e.target.value;

    // Auto-convert the word right before a newly typed space when toggle is ON
    if (
      autoTranslit &&
      nextVal.length > hindiName.length &&
      nextVal.endsWith(" ")
    ) {
      const withoutTrailingSpace = nextVal.slice(0, -1);
      const match = withoutTrailingSpace.match(/^(.*?)([^\s]+)$/);
      if (match) {
        const [, prefix, lastToken] = match;
        if (/[a-zA-Z.]/.test(lastToken)) {
          const converted = transliterateWord(lastToken);
          setLastConversion({
            rawWord: lastToken,
            convertedWord: converted,
            variants: getTransliterationVariants(lastToken),
          });
          setHindiName(`${prefix}${converted} `);
          return;
        }
      }
    }

    setHindiName(nextVal);
  };

  const handleHindiKeyDown = (e) => {
    if (e.key === "Enter" && autoTranslit) {
      e.preventDefault();
      setHindiName((prev) => convertAllRomanWords(prev));
    }
  };

  const handleHindiBlur = () => {
    if (autoTranslit && /[a-zA-Z.]/.test(hindiName)) {
      setHindiName((prev) => convertAllRomanWords(prev));
    }
  };

  const handleUndoLastConversion = () => {
    if (!lastConversion) return;
    const { rawWord, convertedWord } = lastConversion;
    const idx = hindiName.lastIndexOf(convertedWord);
    if (idx !== -1) {
      const restored =
        hindiName.slice(0, idx) +
        rawWord +
        hindiName.slice(idx + convertedWord.length);
      setHindiName(restored);
      setLastConversion(null);
      requestAnimationFrame(() => hindiInputRef.current?.focus());
    }
  };

  const applyVariant = (variant) => {
    if (!lastConversion) return;
    const { convertedWord } = lastConversion;
    const idx = hindiName.lastIndexOf(convertedWord);
    if (idx !== -1) {
      const updated =
        hindiName.slice(0, idx) +
        variant +
        hindiName.slice(idx + convertedWord.length);
      setHindiName(updated);
      setLastConversion({
        ...lastConversion,
        convertedWord: variant,
      });
    }
  };

  const insertHindiChar = (ch) => {
    const input = hindiInputRef.current;
    if (!input) {
      setHindiName((prev) => prev + ch);
      return;
    }
    const start = input.selectionStart ?? hindiName.length;
    const end = input.selectionEnd ?? hindiName.length;
    const next = hindiName.slice(0, start) + ch + hindiName.slice(end);
    setHindiName(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  // Live HTML5 Canvas Composition (350x150 px) & 20-50 KB Compression
  useEffect(() => {
    if (!sourceUrl) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsProcessing(true);
      try {
        const img = await loadImage(sourceUrl);
        if (cancelled) return;

        // Prepare source signature on offscreen canvas (apply Clean Background if enabled)
        const srcCanvas = document.createElement("canvas");
        srcCanvas.width = img.width;
        srcCanvas.height = img.height;
        const sCtx = srcCanvas.getContext("2d");
        sCtx.fillStyle = "#ffffff";
        sCtx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
        sCtx.drawImage(img, 0, 0);
        if (cleanBackground) {
          cleanSignatureBackground(srcCanvas, 0.72, 1.3);
        }

        // Compose final 350x150 canvas
        const outCanvas = document.createElement("canvas");
        outCanvas.width = TARGET_WIDTH;
        outCanvas.height = TARGET_HEIGHT;
        const ctx = outCanvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        // Upper Section (Y: 0 to ~105 px) - clipped cleanly above Hindi text
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, TARGET_WIDTH, UPPER_ZONE_HEIGHT);
        ctx.clip();

        const maxBoxW = 326;
        const maxBoxH = 92;
        const baseScale = Math.min(
          maxBoxW / srcCanvas.width,
          maxBoxH / srcCanvas.height
        );
        const appliedScale = baseScale * (signatureScale / 100);
        const drawW = srcCanvas.width * appliedScale;
        const drawH = srcCanvas.height * appliedScale;
        const drawX = (TARGET_WIDTH - drawW) / 2;
        const drawY = (UPPER_ZONE_HEIGHT - drawH) / 2;

        ctx.drawImage(srcCanvas, drawX, drawY, drawW, drawH);
        ctx.restore();

        // Lower Section (Y: 105 to 145 px) - crisp centered Devanagari Hindi Name
        const trimmedHindi = hindiName.trim();
        if (trimmedHindi) {
          let fontSize = hindiTextSize;
          const fontFamily =
            "'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', 'Segoe UI', sans-serif";
          ctx.fillStyle = "#000000";
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          ctx.font = `600 ${fontSize}px ${fontFamily}`;

          while (
            fontSize > 10 &&
            ctx.measureText(trimmedHindi).width > TARGET_WIDTH - 20
          ) {
            fontSize -= 1;
            ctx.font = `600 ${fontSize}px ${fontFamily}`;
          }

          ctx.fillText(trimmedHindi, TARGET_WIDTH / 2, 134);
        }

        const compressed = await compressCanvasToSpec(outCanvas, {
          dpi: activeSpec.dpi || 200,
          minKB: activeSpec.minKB || 20,
          maxKB: activeSpec.maxKB || 50,
          targetKB: activeSpec.targetKB || 35,
        });

        if (cancelled) return;

        const nextUrl = URL.createObjectURL(compressed.blob);
        if (prevOutputUrlRef.current) {
          URL.revokeObjectURL(prevOutputUrlRef.current);
        }
        prevOutputUrlRef.current = nextUrl;

        setOutput({
          url: nextUrl,
          ...compressed,
        });
      } catch (err) {
        if (!cancelled) {
          setUploadError(err?.message || "Failed to compose UPSSSC signature.");
        }
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    sourceUrl,
    hindiName,
    cleanBackground,
    signatureScale,
    hindiTextSize,
    activeSpec.dpi,
    activeSpec.minKB,
    activeSpec.maxKB,
    activeSpec.targetKB,
  ]);

  const outputFilename = output
    ? formatExportFilename(
        activeSpec,
        output.sizeKB,
        TARGET_WIDTH,
        TARGET_HEIGHT,
        "jpg"
      )
    : getSmartFilename(activeSpec, TARGET_WIDTH, TARGET_HEIGHT, "jpg");
  const hasUnconvertedRoman = /[a-zA-Z]/.test(hindiName);

  // Allow Ctrl+V image paste directly into the UPSSSC signature builder
  useEffect(() => {
    const handlePaste = (e) => {
      const files = e.clipboardData?.files;
      let pastedImage =
        files && files.length > 0
          ? Array.from(files).find((f) => f.type.startsWith("image/"))
          : null;
      if (!pastedImage && e.clipboardData?.items) {
        for (const item of e.clipboardData.items) {
          if (item.kind === "file" && item.type.startsWith("image/")) {
            pastedImage = item.getAsFile();
            if (pastedImage) break;
          }
        }
      }
      if (pastedImage) {
        e.preventDefault();
        handleFile(pastedImage);
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [handleFile]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-block rounded border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            UPSSSC Official Rule
          </span>
          <h2 className="mt-1.5 text-base font-bold text-slate-900 sm:text-lg">
            UPSSSC Dual Signature Builder (Signature + Hindi Name)
          </h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            Combines your signature above + Devanagari Hindi name below on a{" "}
            <span className="font-semibold text-indigo-700">
              350×150 px (20–50 KB)
            </span>{" "}
            white canvas.
          </p>
        </div>

        {sourceUrl && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-slate-900"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Change Signature</span>
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/bmp,image/heic,image/heif"
        aria-label="Upload signature image for UPSSSC builder"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />

      {uploadError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {uploadError}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Input A (Dropzone) + Input B (Live Hindi Translit Input) + Sliders */}
        <div className="space-y-4 lg:col-span-7">
          {/* Input A: Signature File Dropzone */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-700">
              1. Upload Your Normal Signature
            </p>
            <div
              role="button"
              tabIndex={0}
              aria-label="Upload signature image — Click to upload or drag and drop"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer?.files?.[0];
                if (f) handleFile(f);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
                isDragging
                  ? "border-indigo-500 bg-indigo-50/40"
                  : "border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/30"
              }`}
            >
              <Upload
                className="h-6 w-6 shrink-0 text-indigo-600"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p className="mt-2 text-xs font-bold text-slate-900">
                {sourceName
                  ? `Loaded: ${sourceName} (click or paste Ctrl+V to replace)`
                  : "Drop your signature image here — or paste (Ctrl+V) directly"}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  createSampleFile("signature")
                    .then((f) => handleFile(f))
                    .catch((err) => setUploadError(err?.message));
                }}
                className="mt-1 cursor-pointer text-xs font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-800"
              >
                No signature handy? Try with a sample signature
              </button>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Supports JPG, PNG, WebP
              </p>
            </div>
            <p className="mt-2 text-center text-xs text-slate-600">
              Your photos stay on your device—everything runs right inside your browser.
            </p>
          </div>

          {/* Input B: Full Name in Hindi + Live Space/Enter Transliteration */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="upsssc-hindi-name"
                className="text-xs font-bold text-slate-800"
              >
                2. Full Name in Hindi (Devanagari)
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-900 select-none">
                <input
                  type="checkbox"
                  checked={autoTranslit}
                  onChange={(e) => setAutoTranslit(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-indigo-400 text-indigo-600"
                />
                <span>
                  Type in English (Auto-converts to Hindi on Space/Enter)
                </span>
              </label>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={hindiInputRef}
                id="upsssc-hindi-name"
                type="text"
                value={hindiName}
                onChange={handleHindiNameChange}
                onKeyDown={handleHindiKeyDown}
                onBlur={handleHindiBlur}
                placeholder={
                  autoTranslit
                    ? "Type in English e.g. suresh yadav + Space, or paste Hindi"
                    : "Paste or type Hindi e.g. सुरेश यादव"
                }
                style={{
                  fontFamily:
                    "'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', 'Segoe UI', sans-serif",
                }}
                className="flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-base font-semibold text-slate-900 placeholder:text-xs placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />

              {hasUnconvertedRoman && (
                <button
                  type="button"
                  onClick={() => setHindiName((prev) => convertAllRomanWords(prev))}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#D97706] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B45309]"
                >
                  <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Convert to Hindi</span>
                </button>
              )}
            </div>

            {/* Live Preview Hint while typing Roman + Undo / Variant Chips */}
            {autoTranslit && hasUnconvertedRoman && (
              <p className="text-[11px] font-medium text-indigo-700">
                Live preview:{" "}
                <span className="font-bold">
                  {transliterateText(hindiName)}
                </span>{" "}
                (press Space or Enter to convert)
              </p>
            )}

            {lastConversion && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                <button
                  type="button"
                  onClick={handleUndoLastConversion}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Undo2 className="h-3 w-3" aria-hidden="true" />
                  <span>Undo / Edit Raw ({lastConversion.rawWord})</span>
                </button>

                {lastConversion.variants.length > 1 && (
                  <>
                    <span className="text-[11px] text-slate-400">
                      Alternatives:
                    </span>
                    {lastConversion.variants.map((variant) => (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => applyVariant(variant)}
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                          lastConversion.convertedWord === variant
                            ? "bg-[#D97706] text-white"
                            : "border border-indigo-200 bg-indigo-50/50 text-slate-700 hover:border-indigo-400"
                        }`}
                      >
                        {variant}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            {/* Toggleable Quick Hindi Character Pad */}
            <div>
              <button
                type="button"
                onClick={() => setShowCharPad((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline"
              >
                <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showCharPad
                    ? "Hide Quick Hindi Character Pad"
                    : "Show Quick Hindi Character Pad"}
                </span>
              </button>

              {showCharPad && (
                <div className="mt-2 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-2">
                  {QUICK_HINDI_CHARS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => insertHindiChar(ch)}
                      className="h-7 min-w-7 rounded border border-indigo-200 bg-indigo-50/40 px-1.5 text-xs font-semibold text-slate-800 hover:border-indigo-400 hover:bg-indigo-50"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Controls: Clean Background + Sliders */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={cleanBackground}
                  onChange={(e) => setCleanBackground(e.target.checked)}
                  className="h-4 w-4 rounded border-indigo-300 text-indigo-600"
                />
                <SlidersHorizontal
                  className="h-4 w-4 shrink-0 text-indigo-600"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>Clean Background (pure black-on-white scan)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1">
                    <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.5} aria-hidden="true" />
                    <span>Signature Size</span>
                  </span>
                  <span className="font-mono tabular-nums">{signatureScale}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  step={5}
                  value={signatureScale}
                  aria-label="Signature Size"
                  onChange={(e) => setSignatureScale(Number(e.target.value))}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Hindi Text Size</span>
                  <span className="font-mono tabular-nums">{hindiTextSize}px</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={24}
                  step={1}
                  value={hindiTextSize}
                  aria-label="Hindi Text Size"
                  onChange={(e) => setHindiTextSize(Number(e.target.value))}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-indigo-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live 350x150 Preview & Download */}
        <div className="flex flex-col justify-between border-t border-slate-200 pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:border-slate-200 lg:pt-0 lg:pl-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Live Composite Preview
              </span>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-700">
                350×150 px (7:3)
              </span>
            </div>

            <div className="mt-3 flex min-h-44 items-center justify-center rounded-lg border border-slate-200 bg-white p-4">
              {output ? (
                <img
                  src={output.url}
                  alt="UPSSSC Dual Signature with Hindi Name"
                  className="max-w-full rounded border border-slate-200 bg-white"
                />
              ) : (
                <p className="text-center text-xs text-slate-500">
                  Upload your signature on the left to preview the 350×150 px
                  composite image.
                </p>
              )}
            </div>

            <div className="mt-3">
              {isProcessing ? (
                <div className="inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-700">
                  Optimizing 20–50 KB output...
                </div>
              ) : output ? (
                <div
                  role="status"
                  className={`inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono tabular-nums text-xs font-bold ${
                    output.status === "too_low" || output.status === "too_large"
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-[#16A34A]/35 bg-[#DCFCE7] text-emerald-800"
                  }`}
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#15803D]"
                    aria-hidden="true"
                  />
                  <span>
                    {output.status === "too_low"
                      ? `Too small — ${output.sizeKB} KB (portal requires at least ${activeSpec.minKB || 20} KB)`
                      : output.status === "too_large"
                        ? `Too large — ${output.sizeKB} KB (must be under ${activeSpec.maxKB || 50} KB)`
                        : `Ready to upload — ${output.sizeKB} KB (fits UPSSSC PET's ${activeSpec.minKB || 20}–${activeSpec.maxKB || 50} KB limit)`}
                  </span>
                </div>
              ) : null}

              {output && (
                <p className="mt-1.5 font-mono tabular-nums text-[11px] text-slate-600">
                  200 DPI JFIF • JPEG Quality{" "}
                  {Math.round(output.quality * 100)}%
                  {output.wasPadded
                    ? " • Floor-padded above strict 20 KB minimum"
                    : ""}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-xs">
              <span className="font-medium text-slate-600">Auto Filename</span>
              <code className="rounded border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-mono font-bold text-slate-900">
                {outputFilename}
              </code>
            </div>

            {output ? (
              <a
                href={output.url}
                download={outputFilename}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 py-2.5 font-mono tabular-nums text-xs font-bold text-white transition-colors hover:bg-[#B45309] sm:text-sm"
              >
                <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span className="truncate">Download {outputFilename}</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-slate-200 px-4 py-2.5 font-mono tabular-nums text-xs font-bold text-slate-500 sm:text-sm"
              >
                <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span className="truncate">Download {outputFilename}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
