import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileImage,
  HelpCircle,
  Info,
  Layers,
  RotateCw,
  Sparkles,
  UploadCloud,
  ZoomIn,
  ZoomOut,
  Languages,
} from "lucide-react";
import {
  compressCanvasToSpec,
  getNameDateStripHeight,
  loadImage,
  renderTargetCanvas,
} from "../utils/imageProcessor";
import { estimateOptimalThreshold } from "../utils/signatureCleaner";
import UpssscSignatureHelper from "./UpssscSignatureHelper";

function getTodayFormatted() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `DOP: ${dd}-${mm}-${yyyy}`;
}

function formatAspectLabel(w, h) {
  if (!w || !h) return "";
  if (w === 1200 && h === 1800) return '2:3 (4×6")';
  if (w === 560 && h === 160) return "3.5:1 (1:3.5)";
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(w, h);
  const rw = w / d;
  const rh = h / d;
  if (rw <= 20 && rh <= 20) return `${rw}:${rh}`;
  return `${(w / h).toFixed(2)}:1`;
}

function getFilenameTooltip(spec) {
  if (spec.id === "mpsc-photo" || spec.id === "mpsc-signature") {
    return `MPSC strictly rejects uploaded filenames longer than 10 characters. Auto-set to "${spec.autoFilename}" (${spec.autoFilename.length} chars).`;
  }
  if (spec.id === "jee-main-photo" || spec.id === "jee-main-signature") {
    return `NTA JEE Main requires the exact capitalized filename "${spec.autoFilename}". Auto-set to prevent portal rejection.`;
  }
  if (
    spec.id === "upsc-photo" ||
    spec.id === "upsc-triple-sign" ||
    spec.id === "upsc-ifs-photo" ||
    spec.id === "upsc-ifs-sign"
  ) {
    return `UPSC OTR/CSE portals expect the exact filename "${spec.autoFilename}". Auto-set to prevent upload rejection.`;
  }
  if (spec.id === "bpsc-eng-sign" || spec.id === "bpsc-hin-sign") {
    return `Auto-named "${spec.autoFilename}" so English and Hindi signatures stay distinct for BPSC uploads.`;
  }
  return `Auto-named "${spec.autoFilename}" to match ${spec.exam} portal conventions cleanly without spaces or special characters.`;
}

export default function PhotoSignatureResizer({
  activeSpec,
  onOpenHindiHelper,
}) {
  const fileInputRef = useRef(null);
  const cropContainerRef = useRef(null);
  const previousOutputUrlRef = useRef(null);

  const [sourceUrl, setSourceUrl] = useState(null);
  const [sourceName, setSourceName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  // Cropper state
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [containerSize, setContainerSize] = useState({ width: 320, height: 320 });

  // Special feature controls
  const [showFaceGuide, setShowFaceGuide] = useState(true);
  const [tripleSignMode, setTripleSignMode] = useState("stack"); // "stack" | "sheet"

  // Signature Clean White Background state
  const isSignaturePreset = activeSpec.docType
    .toLowerCase()
    .includes("signature");
  const [cleanBgEnabled, setCleanBgEnabled] = useState(false);
  const [inkThreshold, setInkThreshold] = useState(72); // 40% - 90%, default 72%

  // Name & Date strip state (MPPSC / TNPSC auto-enable)
  const [nameDateEnabled, setNameDateEnabled] = useState(
    Boolean(activeSpec.autoEnableNameDate)
  );
  const [autoEnabledNote, setAutoEnabledNote] = useState(
    Boolean(activeSpec.autoEnableNameDate)
  );
  const [candidateName, setCandidateName] = useState("");
  const [photoDate, setPhotoDate] = useState(getTodayFormatted);

  // Tooltip toggle for mobile tap + desktop hover
  const [showFilenameTip, setShowFilenameTip] = useState(false);

  // Output processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputResult, setOutputResult] = useState(null);

  // Sync preset-driven defaults when user switches exam preset
  useEffect(() => {
    const shouldAutoEnable = Boolean(activeSpec.autoEnableNameDate);
    setNameDateEnabled(shouldAutoEnable);
    setAutoEnabledNote(shouldAutoEnable);
    if (activeSpec.specialFeature === "upsc-face-guide") {
      setShowFaceGuide(true);
    }
    if (activeSpec.specialFeature === "upsc-triple-sign") {
      setTripleSignMode("stack");
    }
    setCleanBgEnabled(false);
    setInkThreshold(72);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  }, [activeSpec.id, activeSpec.autoEnableNameDate, activeSpec.specialFeature]);

  const handleAutoDetectThreshold = useCallback(async () => {
    if (!sourceUrl) return;
    try {
      const img = await loadImage(sourceUrl);
      const sampleCanvas = document.createElement("canvas");
      const scale = Math.min(1, 400 / Math.max(img.width, img.height));
      sampleCanvas.width = Math.max(1, Math.round(img.width * scale));
      sampleCanvas.height = Math.max(1, Math.round(img.height * scale));
      const sCtx = sampleCanvas.getContext("2d");
      sCtx.drawImage(img, 0, 0, sampleCanvas.width, sampleCanvas.height);
      const est = estimateOptimalThreshold(sampleCanvas);
      setInkThreshold(Math.round(est * 100));
    } catch {
      // Ignore sample errors
    }
  }, [sourceUrl]);

  // Measure crop container so UPSC 75% Face Coverage Oval aligns with crop box
  useEffect(() => {
    const el = cropContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sourceUrl]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (previousOutputUrlRef.current) {
        URL.revokeObjectURL(previousOutputUrlRef.current);
      }
    };
  }, []);

  const isTripleStack =
    activeSpec.specialFeature === "upsc-triple-sign" &&
    tripleSignMode === "stack";

  // Effective crop aspect ratio
  const cropAspect = useMemo(() => {
    if (isTripleStack) {
      // Single signature slot ratio inside the 500x500 stacked triple canvas
      return 3.4;
    }
    if (nameDateEnabled) {
      const stripH = getNameDateStripHeight(activeSpec.heightPx);
      const photoH = Math.max(1, activeSpec.heightPx - stripH);
      return activeSpec.widthPx / photoH;
    }
    return activeSpec.widthPx / activeSpec.heightPx;
  }, [
    isTripleStack,
    nameDateEnabled,
    activeSpec.widthPx,
    activeSpec.heightPx,
  ]);

  const cropSize = useMemo(() => {
    const padding = 28;
    const availW = Math.max(120, containerSize.width - padding * 2);
    const availH = Math.max(120, containerSize.height - padding * 2);
    let w = availW;
    let h = w / cropAspect;
    if (h > availH) {
      h = availH;
      w = h * cropAspect;
    }
    return {
      width: Math.max(60, Math.round(w)),
      height: Math.max(40, Math.round(h)),
    };
  }, [containerSize.width, containerSize.height, cropAspect]);

  const handleFile = useCallback(
    (file) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setUploadError("Please select a valid image file (JPG, PNG, or WebP).");
        return;
      }
      setUploadError(null);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      const nextUrl = URL.createObjectURL(file);
      setSourceUrl(nextUrl);
      setSourceName(file.name);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
    },
    [sourceUrl]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  // Process image whenever crop, preset, Name+Date, or Triple Sign changes
  useEffect(() => {
    if (!sourceUrl || !croppedAreaPixels) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsProcessing(true);
      try {
        const img = await loadImage(sourceUrl);
        if (cancelled) return;

        const canvas = renderTargetCanvas({
          image: img,
          cropPixels: croppedAreaPixels,
          rotation,
          widthPx: activeSpec.widthPx,
          heightPx: activeSpec.heightPx,
          tripleSignStack: isTripleStack,
          nameDate: nameDateEnabled && !isTripleStack
            ? {
                enabled: true,
                candidateName,
                photoDate,
              }
            : null,
          cleanSignature:
            isSignaturePreset && cleanBgEnabled
              ? {
                  enabled: true,
                  threshold: inkThreshold / 100,
                  contrast: 1.3,
                }
              : null,
        });

        const compressed = await compressCanvasToSpec(canvas, {
          dpi: activeSpec.dpi,
          minKB: activeSpec.minKB,
          maxKB: activeSpec.maxKB,
          targetKB: activeSpec.targetKB,
        });

        if (cancelled) return;

        const previewUrl = URL.createObjectURL(compressed.blob);
        if (previousOutputUrlRef.current) {
          URL.revokeObjectURL(previousOutputUrlRef.current);
        }
        previousOutputUrlRef.current = previewUrl;

        setOutputResult({
          url: previewUrl,
          ...compressed,
        });
      } catch (err) {
        if (!cancelled) {
          setUploadError(err.message || "Failed to process image locally.");
        }
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    sourceUrl,
    croppedAreaPixels,
    rotation,
    activeSpec.id,
    activeSpec.widthPx,
    activeSpec.heightPx,
    activeSpec.dpi,
    activeSpec.minKB,
    activeSpec.maxKB,
    activeSpec.targetKB,
    isTripleStack,
    nameDateEnabled,
    candidateName,
    photoDate,
    isSignaturePreset,
    cleanBgEnabled,
    inkThreshold,
  ]);

  const filenameTooltip = getFilenameTooltip(activeSpec);

  return (
    <section
      aria-labelledby="resizer-workspace-heading"
      className="space-y-4"
    >
      {/* 1. Prominent Live Photo Warning Banner */}
      {activeSpec.livePhotoWarning && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-200/80 text-amber-900">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-amber-900 uppercase">
              {activeSpec.livePhotoWarning.toLowerCase().includes("live")
                ? "Portal Live Capture Notice"
                : "Important Portal Rule"}{" "}
              — {activeSpec.exam}
            </p>
            <p className="mt-0.5 text-sm leading-snug font-medium text-amber-950">
              {activeSpec.livePhotoWarning}
            </p>
          </div>
        </div>
      )}

      {/* UPSSSC Dual Signature Builder OR Standard Cropper Workspace */}
      {activeSpec.specialFeature === "upsssc-hindi-sign" ? (
        <UpssscSignatureHelper activeSpec={activeSpec} />
      ) : (
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="resizer-workspace-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              2. Crop, Format &amp; Compress Locally
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Target:{" "}
              <span className="font-semibold text-blue-900">
                {activeSpec.exam} — {activeSpec.docType}
              </span>{" "}
              ({activeSpec.widthPx}×{activeSpec.heightPx} px •{" "}
              <span className="font-medium text-slate-700">
                Aspect {formatAspectLabel(activeSpec.widthPx, activeSpec.heightPx)}
              </span>{" "}
              • {activeSpec.dpi} DPI • {activeSpec.minKB}–{activeSpec.maxKB} KB)
            </p>
          </div>

          {sourceUrl && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Change Image</span>
            </button>
          )}
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          aria-label="Upload photo or signature image"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />

        {uploadError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {uploadError}
          </div>
        )}

        {/* UPSC Triple Signature Helper Switcher */}
        {activeSpec.specialFeature === "upsc-triple-sign" && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <Layers
                  className="mt-0.5 h-4 w-4 shrink-0 text-blue-900"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold text-blue-950">
                    UPSC Triple Signature Canvas Helper
                  </p>
                  <p className="text-[11px] text-blue-800">
                    Upload one clean signature to auto-stack it 3× vertically, or
                    crop a pre-signed triple sheet.
                  </p>
                </div>
              </div>

              <div
                className="inline-flex rounded-lg border border-blue-200 bg-white p-0.5"
                role="group"
                aria-label="UPSC Triple Signature mode"
              >
                <button
                  type="button"
                  onClick={() => setTripleSignMode("stack")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    tripleSignMode === "stack"
                      ? "bg-blue-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Auto-Stack 1 Sign (×3)
                </button>
                <button
                  type="button"
                  onClick={() => setTripleSignMode("sheet")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    tripleSignMode === "sheet"
                      ? "bg-blue-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Crop Triple Sheet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Clean White Background Filter (Signature presets) */}
        {isSignaturePreset && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <Sparkles
                  className="mt-0.5 h-4 w-4 shrink-0 text-blue-900"
                  aria-hidden="true"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900">
                    ✨ Clean White Background (Remove Paper Shadows)
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Removes yellow lighting, shadows &amp; notebook lines into
                    pure #FFFFFF white with crisp dark ink.
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={cleanBgEnabled}
                  onChange={(e) => setCleanBgEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900"
                />
                <span className="text-xs font-semibold text-slate-700">
                  {cleanBgEnabled ? "Enabled" : "Off"}
                </span>
              </label>
            </div>

            {cleanBgEnabled && (
              <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <label
                    htmlFor="ink-threshold-slider"
                    className="shrink-0 text-xs font-semibold text-slate-700"
                  >
                    Ink Threshold
                  </label>
                  <input
                    id="ink-threshold-slider"
                    type="range"
                    min={40}
                    max={90}
                    step={1}
                    value={inkThreshold}
                    aria-label="Ink Threshold"
                    onChange={(e) => setInkThreshold(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-blue-900"
                  />
                  <span className="w-10 text-right font-mono text-xs font-bold text-blue-900">
                    {inkThreshold}%
                  </span>
                </div>

                {sourceUrl && (
                  <button
                    type="button"
                    onClick={handleAutoDetectThreshold}
                    className="w-fit rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-900 hover:bg-blue-50"
                  >
                    Auto Detect
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* MPPSC / TNPSC & Photo Name + Date Controls */}
        {!isTripleStack && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Calendar
                  className="h-4 w-4 shrink-0 text-blue-900"
                  aria-hidden="true"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Add Name &amp; Date on Photo
                    </span>
                    {autoEnabledNote && nameDateEnabled && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-900">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Required by this exam — enabled automatically.
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Renders a crisp white strip at the bottom with centered black
                    text.
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={nameDateEnabled}
                  onChange={(e) => setNameDateEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900"
                />
                <span className="text-xs font-semibold text-slate-700">
                  {nameDateEnabled ? "Enabled" : "Off"}
                </span>
              </label>
            </div>

            {nameDateEnabled && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="candidate-name-input"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Candidate Name
                    </label>
                    {onOpenHindiHelper && (
                      <button
                        type="button"
                        onClick={onOpenHindiHelper}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-900 hover:underline"
                      >
                        <Languages className="h-3 w-3" aria-hidden="true" />
                        <span>Type Hindi Name</span>
                      </button>
                    )}
                  </div>
                  <input
                    id="candidate-name-input"
                    type="text"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="e.g. RAHUL KUMAR SHARMA"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="photo-date-input"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Date of Photo
                  </label>
                  <input
                    id="photo-date-input"
                    type="text"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    placeholder="DOP: DD-MM-YYYY"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dropzone OR Active Cropper + Live Output Grid */}
        {!sourceUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
              isDragging
                ? "border-blue-900 bg-blue-50"
                : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-slate-100/70"
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-900">
              <UploadCloud className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-900">
              Drop your photo or signature here, or click to browse
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Supports JPG, PNG, WebP. Processed 100% locally via HTML5 Canvas —
              files never leave your browser.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white shadow-sm">
              <FileImage className="h-4 w-4" aria-hidden="true" />
              <span>Select Image File</span>
            </span>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Interactive Cropper */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-slate-600">
                  Source: <span className="text-slate-900">{sourceName}</span>
                </span>

                {activeSpec.specialFeature === "upsc-face-guide" && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-900 select-none">
                    <input
                      type="checkbox"
                      checked={showFaceGuide}
                      onChange={(e) => setShowFaceGuide(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-blue-400 text-blue-900"
                    />
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>75% Face Guide</span>
                  </label>
                )}
              </div>

              {/* Cropper Viewport */}
              <div
                ref={cropContainerRef}
                className="relative h-80 w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-900 sm:h-96"
              >
                <Cropper
                  image={sourceUrl}
                  crop={crop}
                  zoom={zoom}
                  rotation={rotation}
                  aspect={cropAspect}
                  cropSize={cropSize}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                  objectFit="contain"
                />

                {/* UPSC 75% Face Coverage Oval Overlay */}
                {activeSpec.specialFeature === "upsc-face-guide" &&
                  showFaceGuide && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      <div
                        style={{
                          width: cropSize.width,
                          height: cropSize.height,
                        }}
                        className="relative"
                      >
                        <svg
                          viewBox="0 0 100 100"
                          className="h-full w-full"
                          preserveAspectRatio="none"
                        >
                          <ellipse
                            cx="50"
                            cy="46"
                            rx="29"
                            ry="37.5"
                            fill="rgba(56, 189, 248, 0.10)"
                            stroke="#38bdf8"
                            strokeWidth="1.5"
                            strokeDasharray="3 2"
                          />
                          <line
                            x1="28"
                            y1="42"
                            x2="72"
                            y2="42"
                            stroke="rgba(255,255,255,0.45)"
                            strokeWidth="0.6"
                            strokeDasharray="2 2"
                          />
                        </svg>
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-sky-300">
                          Align face inside oval (~75% coverage)
                        </span>
                      </div>
                    </div>
                  )}
              </div>

              {/* Zoom & Rotate Controls */}
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-w-[180px] flex-1 items-center gap-2">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
                    className="rounded border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    aria-label="Zoom level"
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-blue-900"
                  />
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                    className="rounded border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-right font-mono text-xs text-slate-600">
                    {zoom.toFixed(1)}×
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Rotate 90°</span>
                </button>
              </div>
            </div>

            {/* Right: Processed Preview & Download */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Processed Output Preview
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {activeSpec.widthPx}×{activeSpec.heightPx} px
                  </span>
                </div>

                {/* Output Image Stage */}
                <div className="mt-3 flex min-h-56 items-center justify-center rounded-lg border border-slate-200 bg-white p-4">
                  {outputResult ? (
                    <img
                      src={outputResult.url}
                      alt={`Processed ${activeSpec.exam} ${activeSpec.docType}`}
                      className="max-h-60 max-w-full rounded border border-slate-200 object-contain shadow-xs"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">
                      Rendering preview...
                    </span>
                  )}
                </div>

                {/* Validation Badge */}
                <div className="mt-3">
                  {isProcessing ? (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
                      <span>Optimizing KB size locally...</span>
                    </div>
                  ) : outputResult ? (
                    outputResult.isValid ? (
                      <div
                        role="status"
                        className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>
                          Valid: {outputResult.sizeKB} KB (Allowed:{" "}
                          {activeSpec.minKB}–{activeSpec.maxKB} KB)
                        </span>
                      </div>
                    ) : (
                      <div
                        role="alert"
                        className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900"
                      >
                        <AlertTriangle
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Size: {outputResult.sizeKB} KB (Allowed:{" "}
                          {activeSpec.minKB}–{activeSpec.maxKB} KB)
                        </span>
                      </div>
                    )
                  ) : null}

                  {outputResult && (
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {activeSpec.dpi} DPI JFIF • JPEG Quality{" "}
                      {Math.round(outputResult.quality * 100)}%
                      {outputResult.wasPadded
                        ? " • Floor-padded to meet strict portal min KB"
                        : ""}
                    </p>
                  )}
                </div>
              </div>

              {/* Auto-Filename Info + Download Button */}
              <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4">
                <div className="relative flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600">
                    <span>Download as</span>
                    <button
                      type="button"
                      onClick={() => setShowFilenameTip((v) => !v)}
                      onMouseEnter={() => setShowFilenameTip(true)}
                      onMouseLeave={() => setShowFilenameTip(false)}
                      aria-label="Why is this filename auto-set?"
                      title={filenameTooltip}
                      className="rounded-full text-slate-400 hover:text-blue-900 focus:text-blue-900 focus:outline-none"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                    </button>
                  </span>
                  <code className="rounded bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-900">
                    {activeSpec.autoFilename}
                  </code>

                  {showFilenameTip && (
                    <div
                      role="tooltip"
                      className="absolute right-0 bottom-full left-0 z-20 mb-2 rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-[11px] leading-relaxed text-white shadow-lg"
                    >
                      <div className="flex items-start gap-1.5">
                        <Info
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300"
                          aria-hidden="true"
                        />
                        <span>{filenameTooltip}</span>
                      </div>
                    </div>
                  )}
                </div>

                {outputResult ? (
                  <a
                    href={outputResult.url}
                    download={activeSpec.autoFilename}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Download {activeSpec.autoFilename}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 py-2.5 text-sm font-bold text-slate-500"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Download {activeSpec.autoFilename}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      )}
    </section>
  );
}
