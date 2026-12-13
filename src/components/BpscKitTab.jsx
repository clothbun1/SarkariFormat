import { useCallback, useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import {
  AlertCircle,
  CheckCircle2,
  Crop,
  Download,
  FileUp,
  ImagePlus,
  Loader2,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  Languages,
} from "lucide-react";
import {
  compressCanvasToSpec,
  loadImage,
  renderTargetCanvas,
} from "../utils/imageProcessor";
import { estimateOptimalThreshold } from "../utils/signatureCleaner";
import { getSmartFilename } from "../utils/filenameHelper";
import { compressPdfFile } from "../utils/pdfTools";
import { PdfProgressBar } from "./pdf/PdfUiShared";
import { FormAcceptanceCard, SmallpdfDropzone } from "./SmallpdfDropzone";

const SIGN_WIDTH = 300;
const SIGN_HEIGHT = 180;
const SIGN_DPI = 200;
const SIGN_MIN_KB = 5;
const SIGN_MAX_KB = 20;
const SIGN_TARGET_KB = 14;

function getCenterCropPixels(imgWidth, imgHeight, targetAspect) {
  const imgAspect = imgWidth / imgHeight;
  let cropW = imgWidth;
  let cropH = imgHeight;
  let x = 0;
  let y = 0;

  if (imgAspect > targetAspect) {
    cropW = imgHeight * targetAspect;
    x = (imgWidth - cropW) / 2;
  } else {
    cropH = imgWidth / targetAspect;
    y = (imgHeight - cropH) / 2;
  }

  return { x, y, width: cropW, height: cropH };
}

function BpscSignatureCard({
  presetKey,
  title,
  subtitle,
  badgeLabel,
  onOpenHindiHelper,
  onProcessedOutput = null,
  autoPasteIfEmpty = false,
}) {
  const smartFilename = getSmartFilename(
    { exam: "BPSC", docType: title },
    SIGN_WIDTH,
    SIGN_HEIGHT,
    "jpg"
  );
  const inputRef = useRef(null);
  const prevOutputUrlRef = useRef(null);

  const [sourceUrl, setSourceUrl] = useState(null);
  const [sourceName, setSourceName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropPixels, setCropPixels] = useState(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [cleanThreshold, setCleanThreshold] = useState(0.72);
  const [output, setOutput] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (prevOutputUrlRef.current) URL.revokeObjectURL(prevOutputUrlRef.current);
    };
  }, []);

  const processCrop = useCallback(
    async (imgSrc, pixels, cleanOpts = null) => {
      setIsProcessing(true);
      setError(null);
      try {
        const img = await loadImage(imgSrc);
        const effectivePixels =
          pixels ||
          getCenterCropPixels(img.width, img.height, SIGN_WIDTH / SIGN_HEIGHT);

        const canvas = renderTargetCanvas({
          image: img,
          cropPixels: effectivePixels,
          widthPx: SIGN_WIDTH,
          heightPx: SIGN_HEIGHT,
          cleanSignature: cleanOpts?.enabled
            ? {
                enabled: true,
                threshold: cleanOpts.threshold ?? 0.72,
                contrast: 1.3,
              }
            : null,
        });

        const compressed = await compressCanvasToSpec(canvas, {
          dpi: SIGN_DPI,
          minKB: SIGN_MIN_KB,
          maxKB: SIGN_MAX_KB,
          targetKB: SIGN_TARGET_KB,
        });

        const nextUrl = URL.createObjectURL(compressed.blob);
        if (prevOutputUrlRef.current)
          URL.revokeObjectURL(prevOutputUrlRef.current);
        prevOutputUrlRef.current = nextUrl;

        setOutput({
          url: nextUrl,
          ...compressed,
        });

        if (onProcessedOutput && compressed?.blob) {
          onProcessedOutput({
            key: presetKey,
            id: presetKey,
            docType: title,
            widthPx: SIGN_WIDTH,
            heightPx: SIGN_HEIGHT,
            dpi: SIGN_DPI,
            minKB: SIGN_MIN_KB,
            maxKB: SIGN_MAX_KB,
            filename: smartFilename,
            blob: compressed.blob,
            sizeKB: compressed.sizeKB,
            isValid: compressed.isValid,
          });
        }
      } catch (err) {
        setError(err?.message || "Failed to process signature image.");
      } finally {
        setIsProcessing(false);
      }
    },
    [presetKey, title, smartFilename, onProcessedOutput]
  );

  const handleThresholdChange = (nextPct) => {
    const nextThreshold = nextPct / 100;
    setCleanThreshold(nextThreshold);
    if (sourceUrl) {
      processCrop(sourceUrl, cropPixels, {
        enabled: true,
        threshold: nextThreshold,
      });
    }
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file (JPG, PNG, or WebP).");
      return;
    }
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    const nextSourceUrl = URL.createObjectURL(file);
    setSourceUrl(nextSourceUrl);
    setSourceName(file.name);
    setShowCropper(false);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropPixels(null);
    setShowOriginal(false);

    let nextThreshold = 0.72;
    try {
      const img = await loadImage(nextSourceUrl);
      const sampleCanvas = document.createElement("canvas");
      const scale = Math.min(1, 350 / Math.max(img.width, img.height));
      sampleCanvas.width = Math.max(1, Math.round(img.width * scale));
      sampleCanvas.height = Math.max(1, Math.round(img.height * scale));
      sampleCanvas
        .getContext("2d")
        .drawImage(img, 0, 0, sampleCanvas.width, sampleCanvas.height);
      nextThreshold = estimateOptimalThreshold(sampleCanvas);
      setCleanThreshold(nextThreshold);
    } catch {
      nextThreshold = 0.72;
    }

    processCrop(nextSourceUrl, null, {
      enabled: true,
      threshold: nextThreshold,
    });
  };

  // Re-run compression when user adjusts crop inside optional cropper
  useEffect(() => {
    if (!showCropper || !sourceUrl || !cropPixels) return;
    const timer = setTimeout(() => {
      processCrop(sourceUrl, cropPixels, {
        enabled: true,
        threshold: cleanThreshold,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [showCropper, sourceUrl, cropPixels, cleanThreshold, processCrop]);

  const handleCardPaste = useCallback(
    (e) => {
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
        e.stopPropagation();
        handleFile(pastedImage);
      }
    },
    [handleFile]
  );

  // Allow Ctrl+V image paste into the first empty signature card on the BPSC screen
  useEffect(() => {
    if (!autoPasteIfEmpty || sourceUrl) return undefined;
    const onWindowPaste = (e) => handleCardPaste(e);
    window.addEventListener("paste", onWindowPaste);
    return () => window.removeEventListener("paste", onWindowPaste);
  }, [autoPasteIfEmpty, sourceUrl, handleCardPaste]);

  return (
    <article
      onPaste={handleCardPaste}
      className="flex flex-col justify-between py-5 first:pt-0 last:pb-0 lg:px-5 lg:py-0 lg:first:pl-0 lg:last:pr-0"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F3E4E7] pb-3.5">
          <div>
            <span className="inline-block rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
              {badgeLabel}
            </span>
            <h2 className="mt-1.5 font-display text-sm font-bold text-zinc-900">
              {title}
            </h2>
            <p className="text-[11px] text-zinc-600">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {onOpenHindiHelper && (
              <button
                type="button"
                onClick={onOpenHindiHelper}
                title="Open English to Hindi Transliterator"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#F3E4E7] bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:border-rose-300 hover:text-zinc-900"
              >
                <Languages className="h-3 w-3 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
                <span>अ/A Hindi</span>
              </button>
            )}
            <code className="shrink-0 rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-1 font-mono text-[11px] font-semibold text-zinc-800">
              {smartFilename}
            </code>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          aria-label={`Upload ${title}`}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />

        {/* Empty State: Smallpdf-style Compact Dropzone */}
        {!sourceUrl && !isProcessing && (
          <div className="mt-4">
            <SmallpdfDropzone
              compact
              accent="rose"
              ctaText="Choose File"
              dropHint="Drop signature image here — or paste (Ctrl+V) directly"
              supportText="Supports JPG, PNG • 300×180 px (5–20 KB)"
              onClick={() => inputRef.current?.click()}
              onFiles={(f) => handleFile(f)}
            />
          </div>
        )}

        {/* Processing State */}
        {isProcessing && !output && (
          <div className="mt-4 flex min-h-48 flex-col items-center justify-center rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-6 text-center">
            <Loader2
              className="h-6 w-6 animate-spin text-blue-900"
              aria-hidden="true"
            />
            <p className="mt-2 text-xs font-semibold text-blue-950">
              Resizing to 300×180 px &amp; compressing (5–20 KB)...
            </p>
          </div>
        )}

        {/* Ready State */}
        {output && (
          <div className="mt-4 space-y-3">
            {showCropper && sourceUrl ? (
              <div className="space-y-2">
                <div className="relative h-44 w-full overflow-hidden rounded-lg border border-slate-300 bg-slate-900">
                  <Cropper
                    image={sourceUrl}
                    crop={crop}
                    zoom={zoom}
                    aspect={SIGN_WIDTH / SIGN_HEIGHT}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={(_, px) => setCropPixels(px)}
                    objectFit="contain"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Zoom
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    aria-label={`${title} zoom`}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-rose-600"
                  />
                </div>
              </div>
            ) : (
              <div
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
                className={`flex h-36 flex-col items-center justify-center rounded-lg border bg-[#FAF8F8] p-3 ${
                  isDragging ? "border-rose-500 bg-rose-50/40" : "border-[#F3E4E7]"
                }`}
              >
                <img
                  src={showOriginal && sourceUrl ? sourceUrl : output.url}
                  alt={
                    showOriginal
                      ? `Original upload for ${title}`
                      : `Processed ${title}`
                  }
                  className="max-h-28 max-w-full rounded border border-[#F3E4E7] bg-white object-contain"
                />
                {showOriginal && (
                  <p className="mt-1 text-[10px] font-semibold text-rose-700">
                    Viewing original — whitened #FFFFFF version ready
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                role="status"
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono tabular-nums text-[11px] font-bold ${
                  output.sizeKB < SIGN_MIN_KB || output.sizeKB > SIGN_MAX_KB
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {output.sizeKB < SIGN_MIN_KB
                    ? `Too small — ${output.sizeKB} KB (portal requires at least ${SIGN_MIN_KB} KB)`
                    : output.sizeKB > SIGN_MAX_KB
                      ? `Too large — ${output.sizeKB} KB (must be under ${SIGN_MAX_KB} KB)`
                      : `Ready to upload — ${output.sizeKB} KB (fits BPSC's ${SIGN_MIN_KB}–${SIGN_MAX_KB} KB limit)`}
                </span>
              </span>
              <span className="font-mono tabular-nums text-[11px] text-zinc-600">
                300×180 px
              </span>
            </div>

            <p className="truncate text-[11px] text-zinc-600">
              Source: {sourceName}
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
          >
            {error}
          </div>
        )}
      </div>

      {output && (
        <div className="mt-4 space-y-2.5 border-t border-[#F3E4E7] pt-3">
          <div className="space-y-2 border-b border-[#F3E4E7] pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-800">
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
                <span>Auto-Whitened #FFFFFF</span>
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-zinc-700 select-none">
                <input
                  type="checkbox"
                  checked={showOriginal}
                  onChange={(e) => setShowOriginal(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-rose-300 text-rose-600"
                />
                <span>Show Original</span>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor={`${presetKey}-threshold`}
                className="shrink-0 text-[11px] font-semibold text-zinc-600"
              >
                Threshold
              </label>
              <input
                id={`${presetKey}-threshold`}
                type="range"
                min={40}
                max={90}
                step={1}
                value={Math.round(cleanThreshold * 100)}
                onChange={(e) => handleThresholdChange(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-rose-600"
              />
              <span className="w-8 text-right font-mono tabular-nums text-[11px] font-bold text-rose-700">
                {Math.round(cleanThreshold * 100)}%
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#F3E4E7] bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-zinc-900"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCropper((v) => !v)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#F3E4E7] bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-zinc-900"
            >
              <Crop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showCropper ? "Done Crop" : "Adjust Crop"}</span>
            </button>
          </div>

          <a
            href={output.url}
            download={smartFilename}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-rose-700"
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>Download {smartFilename}</span>
          </a>
        </div>
      )}
    </article>
  );
}

function BpscPdfCompressCard({ onProcessedOutput = null }) {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [grayscaleEnhance, setGrayscaleEnhance] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  const runCompress = async (file, enhanceFlag = grayscaleEnhance) => {
    if (!file) return;
    setError(null);
    setResult(null);
    setIsProcessing(true);
    setProgress({
      stage: "starting",
      percent: 8,
      message: "Rendering PDF pages locally...",
    });

    try {
      const res = await compressPdfFile(file, {
        maxKB: 100,
        targetKB: 90,
        grayscaleEnhance: enhanceFlag,
        onProgress: setProgress,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);

      if (onProcessedOutput && res?.blob) {
        onProcessedOutput({
          key: "pdf",
          id: "pdf",
          docType: "100 KB Certificate PDF",
          widthPx: null,
          heightPx: null,
          dpi: 150,
          minKB: 10,
          maxKB: 100,
          filename: `${file.name.replace(/\.pdf$/i, "")}-100kb.pdf`,
          blob: res.blob,
          sizeKB: res.compressedKB,
          isValid: res.hitTarget,
        });
      }
    } catch (err) {
      setError(
        err?.message ||
          "Could not compress this PDF. If password-protected, unlock it in PDF Problem first."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFile = (file) => {
    if (!file) return;
    if (
      !file.name.toLowerCase().endsWith(".pdf") &&
      file.type !== "application/pdf"
    ) {
      setError("Please upload a valid .pdf document.");
      return;
    }
    setSelectedFile(file);
    runCompress(file, grayscaleEnhance);
  };

  const handleCardPaste = useCallback(
    (e) => {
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
        e.stopPropagation();
        handleFile(pastedImage);
      }
    },
    [handleFile]
  );

  // Allow Ctrl+V image paste into the first empty signature card on the BPSC screen
  useEffect(() => {
    if (!autoPasteIfEmpty || sourceUrl) return undefined;
    const onWindowPaste = (e) => handleCardPaste(e);
    window.addEventListener("paste", onWindowPaste);
    return () => window.removeEventListener("paste", onWindowPaste);
  }, [autoPasteIfEmpty, sourceUrl, handleCardPaste]);

  return (
    <article
      onPaste={handleCardPaste}
      className="flex flex-col justify-between py-5 first:pt-0 last:pb-0 lg:px-5 lg:py-0 lg:first:pl-0 lg:last:pr-0"
    >
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-[#F3E4E7] pb-3.5">
          <div>
            <span className="inline-block rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
              Documents PDF
            </span>
            <h2 className="mt-1.5 font-display text-sm font-bold text-zinc-900">
              100 KB Certificate PDF Compressor
            </h2>
            <p className="text-[11px] text-zinc-600">
              10th Marksheet, Domicile &amp; Caste PDFs under 100 KB
            </p>
          </div>
          <span className="shrink-0 rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-1 font-mono tabular-nums text-[11px] font-semibold text-zinc-700">
            ≤100 KB
          </span>
        </div>

        {/* Grayscale Document Enhance Toggle */}
        <label className="mt-3 flex cursor-pointer items-center justify-between border-b border-[#F3E4E7] pb-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
            <span>Grayscale Text Enhance</span>
          </span>
          <input
            type="checkbox"
            checked={grayscaleEnhance}
            onChange={(e) => {
              const next = e.target.checked;
              setGrayscaleEnhance(next);
              if (selectedFile) runCompress(selectedFile, next);
            }}
            className="h-4 w-4 rounded border-rose-300 text-rose-600"
          />
        </label>

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          aria-label="Upload PDF for 100 KB BPSC compression"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />

        {/* Empty State */}
        {!selectedFile && !isProcessing && (
          <div className="mt-3">
            <SmallpdfDropzone
              compact
              accent="emerald"
              ctaText="Choose File"
              dropHint="Drop certificate PDF here"
              supportText="Supports PDF up to 25 MB • Strictly < 100 KB"
              onClick={() => inputRef.current?.click()}
              onFiles={(f) => handleFile(f)}
            />
          </div>
        )}

        {/* Processing State */}
        {isProcessing && (
          <div className="mt-3">
            <PdfProgressBar progress={progress} />
          </div>
        )}

        {/* Ready State */}
        {result && !isProcessing && (
          <div className="mt-3">
            <FormAcceptanceCard
              targetLabel={`BPSC Certificate PDF: Max 100 KB • ${selectedFile?.name}`}
              isValid={result.hitTarget}
              resultLabel={
                result.hitTarget
                  ? `Ready to upload — ${result.compressedKB} KB (fits BPSC's 1–100 KB limit)`
                  : `Too large — ${result.compressedKB} KB (must be under 100 KB)`
              }
              metaLine={`${result.originalKB} KB → ${result.compressedKB} KB • ${result.pageCount} page(s)`}
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
          >
            {error}
          </div>
        )}
      </div>

      {result && !isProcessing && (
        <div className="mt-4 space-y-2 border-t border-[#F3E4E7] pt-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[#F3E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-zinc-900"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replace PDF</span>
          </button>
          <a
            href={result.url}
            download={getSmartFilename({ exam: "BPSC", docType: "Certificate" }, null, null, "pdf")}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-rose-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              Download {getSmartFilename({ exam: "BPSC", docType: "Certificate" }, null, null, "pdf")}
            </span>
          </a>
        </div>
      )}
    </article>
  );
}

export default function BpscKitTab({
  onOpenHindiHelper,
  onProcessedOutput = null,
  embedded = false,
}) {
  return (
    <section
      aria-labelledby="bpsc-kit-heading"
      className={
        embedded
          ? "divide-y divide-[#F3E4E7]"
          : "divide-y divide-[#F3E4E7] rounded-xl border border-[#F3E4E7] bg-white"
      }
    >
      {/* Top BPSC Webcam Notice & Privacy Header */}
      <div className={embedded ? "pb-5" : "p-5 sm:p-6"}>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id="bpsc-kit-heading"
              className="font-display text-xl font-extrabold text-zinc-900 sm:text-2xl"
            >
              BPSC Kit (Dual Signatures + 100 KB PDF)
            </h1>
            <p className="text-xs text-zinc-600 sm:text-sm">
              Prepare all 3 required BPSC upload files on one screen
            </p>
          </div>
          <div
            role="status"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F3E4E7] bg-[#FAF8F8] px-3.5 py-1.5 text-xs font-semibold text-zinc-700"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
            <span>100% Private — Processed locally in your browser</span>
          </div>
        </div>

        <div
          role="note"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="leading-relaxed font-medium">
            <strong>Live Photo Reminder:</strong> BPSC captures candidate
            photographs live via webcam directly on{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold text-amber-900">
              bpsconline.bihar.gov.in
            </code>
            . Use the 3 upload slots below for your English signature, Hindi
            signature, and 100 KB certificates.
          </p>
        </div>
      </div>

      {/* 3 Active Upload Columns separated by hairline dividers */}
      <div
        className={
          embedded
            ? "grid grid-cols-1 divide-y divide-[#F3E4E7] pt-5 lg:grid-cols-3 lg:divide-x lg:divide-y-0"
            : "grid grid-cols-1 divide-y divide-[#F3E4E7] p-5 sm:p-6 lg:grid-cols-3 lg:divide-x lg:divide-y-0"
        }
      >
        <BpscSignatureCard
          presetKey="bpsc-eng-sign"
          badgeLabel="Card 1 • English"
          title="English Signature"
          subtitle="300×180 px • 5–20 KB (target ~14 KB)"
          autoPasteIfEmpty
          onProcessedOutput={onProcessedOutput}
        />
        <BpscSignatureCard
          presetKey="bpsc-hin-sign"
          badgeLabel="Card 2 • Hindi"
          title="Hindi Signature"
          subtitle="300×180 px • 5–20 KB (target ~14 KB)"
          onOpenHindiHelper={onOpenHindiHelper}
          onProcessedOutput={onProcessedOutput}
        />
        <BpscPdfCompressCard onProcessedOutput={onProcessedOutput} />
      </div>
    </section>
  );
}
