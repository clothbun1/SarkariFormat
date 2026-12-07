import { useCallback, useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import {
  AlertTriangle,
  CheckCircle2,
  Crop,
  Download,
  FileUp,
  ImagePlus,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  Languages,
} from "lucide-react";
import {
  compressCanvasToSpec,
  loadImage,
  renderTargetCanvas,
} from "../utils/imageProcessor";
import { estimateOptimalThreshold } from "../utils/signatureCleaner";
import { compressPdfFile } from "../utils/pdfTools";
import { PdfProgressBar, PdfResultBadge } from "./pdf/PdfUiShared";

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
  title,
  subtitle,
  filename,
  badgeLabel,
  onOpenHindiHelper,
}) {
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
  const [cleanPaper, setCleanPaper] = useState(false);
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
      } catch (err) {
        setError(err?.message || "Failed to process signature image.");
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const handleToggleCleanPaper = async () => {
    if (!sourceUrl) return;
    const nextEnabled = !cleanPaper;
    let nextThreshold = cleanThreshold;

    if (nextEnabled) {
      try {
        const img = await loadImage(sourceUrl);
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
    }

    setCleanPaper(nextEnabled);
    processCrop(sourceUrl, cropPixels, {
      enabled: nextEnabled,
      threshold: nextThreshold,
    });
  };

  const handleFile = (file) => {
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
    setCleanPaper(false);
    processCrop(nextSourceUrl, null, { enabled: false });
  };

  // Re-run compression when user adjusts crop inside optional cropper
  useEffect(() => {
    if (!showCropper || !sourceUrl || !cropPixels) return;
    const timer = setTimeout(() => {
      processCrop(sourceUrl, cropPixels, {
        enabled: cleanPaper,
        threshold: cleanThreshold,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [showCropper, sourceUrl, cropPixels, cleanPaper, cleanThreshold, processCrop]);

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="inline-block rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-900 ring-1 ring-blue-200">
              {badgeLabel}
            </span>
            <h2 className="mt-1.5 text-sm font-bold text-slate-900">{title}</h2>
            <p className="text-[11px] text-slate-500">{subtitle}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenHindiHelper && (
              <button
                type="button"
                onClick={onOpenHindiHelper}
                title="Open English to Hindi Transliterator"
                className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-900 hover:bg-blue-100"
              >
                <Languages className="h-3 w-3" aria-hidden="true" />
                <span>अ/A Hindi</span>
              </button>
            )}
            <code className="shrink-0 rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
              {filename}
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

        {/* Empty State: Clickable & Draggable Dropzone */}
        {!sourceUrl && !isProcessing && (
          <div
            role="button"
            tabIndex={0}
            aria-label={`Upload ${title} — Click to upload or drag and drop`}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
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
            className={`mt-4 flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
              isDragging
                ? "border-blue-900 bg-blue-50"
                : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-slate-100/70"
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-900">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2.5 text-xs font-bold text-slate-900">
              Click to upload or drag &amp; drop
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Auto-crops to 300×180 px • 5–20 KB (~14 KB)
            </p>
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
                    className="h-1.5 flex-1 cursor-pointer accent-blue-900"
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
                className={`flex h-36 items-center justify-center rounded-lg border bg-slate-50 p-3 ${
                  isDragging ? "border-blue-900 bg-blue-50" : "border-slate-200"
                }`}
              >
                <img
                  src={output.url}
                  alt={`Processed ${title}`}
                  className="max-h-full max-w-full rounded border border-slate-200 bg-white object-contain shadow-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Valid: {output.sizeKB} KB (5–20 KB)
                </span>
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                300×180 px
              </span>
            </div>

            <p className="truncate text-[11px] text-slate-500">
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
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleToggleCleanPaper}
            aria-pressed={cleanPaper}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              cleanPaper
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50/50"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {cleanPaper ? "Clean White Paper: ON" : "Clean White Paper"}
            </span>
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCropper((v) => !v)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Crop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showCropper ? "Done Crop" : "Adjust Crop"}</span>
            </button>
          </div>

          <a
            href={output.url}
            download={filename}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download {filename}</span>
          </a>
        </div>
      )}
    </article>
  );
}

function BpscPdfCompressCard() {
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

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="inline-block rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-900 ring-1 ring-indigo-200">
              Documents PDF
            </span>
            <h2 className="mt-1.5 text-sm font-bold text-slate-900">
              100 KB Certificate PDF Compressor
            </h2>
            <p className="text-[11px] text-slate-500">
              10th Marksheet, Domicile &amp; Caste PDFs under 100 KB
            </p>
          </div>
          <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
            ≤100 KB
          </span>
        </div>

        {/* Grayscale Document Enhance Toggle */}
        <label className="mt-3 flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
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
            className="h-4 w-4 rounded border-slate-300 text-blue-900"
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
          <div
            role="button"
            tabIndex={0}
            aria-label="Upload Certificate PDF — Click to upload or drag and drop"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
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
            className={`mt-3 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
              isDragging
                ? "border-blue-900 bg-blue-50"
                : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-slate-100/70"
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-900">
              <FileUp className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2.5 text-xs font-bold text-slate-900">
              Click to upload or drag &amp; drop PDF
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Auto-scales strictly under 100 KB (~85–95 KB)
            </p>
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
          <div className="mt-3 space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <PdfResultBadge
              hitTarget={result.hitTarget}
              sizeKB={result.compressedKB}
              limitText="Max 100 KB"
            />
            <div className="text-[11px] text-slate-600">
              <p className="truncate font-semibold text-slate-900">
                {selectedFile?.name}
              </p>
              <p className="mt-0.5">
                {result.originalKB} KB →{" "}
                <strong className="text-blue-900">{result.compressedKB} KB</strong>{" "}
                • {result.pageCount} page{result.pageCount > 1 ? "s" : ""}
              </p>
            </div>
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
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replace PDF</span>
          </button>
          <a
            href={result.url}
            download={`${selectedFile.name.replace(/\.pdf$/i, "")}-100kb.pdf`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download 100KB PDF</span>
          </a>
        </div>
      )}
    </article>
  );
}

export default function BpscKitTab({ onOpenHindiHelper }) {
  return (
    <section aria-labelledby="bpsc-kit-heading" className="space-y-4">
      {/* Top BPSC Webcam Notice & Privacy Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id="bpsc-kit-heading"
              className="text-lg font-bold text-slate-900 sm:text-xl"
            >
              BPSC Kit (Dual Signatures + 100 KB PDF)
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Prepare all 3 required BPSC upload files on one screen
            </p>
          </div>
          <div
            role="status"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
          >
            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>100% Private — Processed locally in your browser</span>
          </div>
        </div>

        <div
          role="note"
          className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p className="leading-relaxed font-medium">
            <strong>Live Photo Reminder:</strong> BPSC captures candidate
            photographs live via webcam directly on{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold text-amber-900">
              bpsconline.bihar.gov.in
            </code>
            . Use the 3 upload cards below for your English signature, Hindi
            signature, and 100 KB certificates.
          </p>
        </div>
      </div>

      {/* 3 Active Clickable Upload Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <BpscSignatureCard
          badgeLabel="Card 1 • English"
          title="English Signature"
          subtitle="300×180 px • 5–20 KB (target ~14 KB)"
          filename="bpsc-eng-sign.jpg"
        />
        <BpscSignatureCard
          badgeLabel="Card 2 • Hindi"
          title="Hindi Signature"
          subtitle="300×180 px • 5–20 KB (target ~14 KB)"
          filename="bpsc-hin-sign.jpg"
          onOpenHindiHelper={onOpenHindiHelper}
        />
        <BpscPdfCompressCard />
      </div>
    </section>
  );
}
