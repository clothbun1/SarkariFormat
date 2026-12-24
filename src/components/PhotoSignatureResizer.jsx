import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import {
  AlertCircle,
  Camera,
  Download,
  Eye,
  HelpCircle,
  Info,
  Layers,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Type,
  Upload,
  ZoomIn,
  ZoomOut,
  Languages,
} from "lucide-react";
import { CUSTOM_PRESET_ID } from "../data/examPresets";
import { useLanguage } from "../context/LanguageContext";
import {
  compressCanvasToSpec,
  getNameDateStripHeight,
  loadImage,
  renderTargetCanvas,
} from "../utils/imageProcessor";
import { estimateOptimalThreshold } from "../utils/signatureCleaner";
import { getSmartFilename, formatExportFilename } from "../utils/filenameHelper";
import { createSampleFile } from "../utils/sampleGenerator";
import { validateImageFile } from "../utils/fileValidation";
import BeforeAfterSplitPreview from "./BeforeAfterSplitPreview";
import UpssscSignatureHelper from "./UpssscSignatureHelper";
import CameraCaptureModal from "./CameraCaptureModal";
import CopyButton from "./CopyButton";
import { FormAcceptanceCard, SmallpdfDropzone } from "./SmallpdfDropzone";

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
  activeSpec: rawActiveSpec,
  onOpenHindiHelper,
  customConfig = null,
  onCustomConfigChange = null,
  onProcessedOutput = null,
  onChangeExam = null,
  embedded = false,
}) {
  const activeSpec = useMemo(
    () => ({
      id: CUSTOM_PRESET_ID,
      category: "Custom",
      exam: "Custom Size",
      docType: "Document",
      widthPx: 350,
      heightPx: 450,
      dpi: 200,
      minKB: 10,
      maxKB: 50,
      targetKB: 35,
      autoFilename: "resized-document.jpg",
      ...(rawActiveSpec || {}),
      exam: rawActiveSpec?.exam || "Custom Size",
      docType: rawActiveSpec?.docType || "Document",
      widthPx: Number(rawActiveSpec?.widthPx) || 350,
      heightPx: Number(rawActiveSpec?.heightPx) || 450,
      dpi: Number(rawActiveSpec?.dpi) || 200,
      minKB:
        rawActiveSpec?.minKB != null && Number.isFinite(Number(rawActiveSpec.minKB))
          ? Number(rawActiveSpec.minKB)
          : 10,
      maxKB: Number(rawActiveSpec?.maxKB) || 50,
      autoFilename: rawActiveSpec?.autoFilename || "resized-document.jpg",
    }),
    [rawActiveSpec]
  );
  const fileInputRef = useRef(null);
  const cropContainerRef = useRef(null);
  const previousOutputUrlRef = useRef(null);
  const { lang, t } = useLanguage();

  const [sourceUrl, setSourceUrl] = useState(null);
  const [sourceName, setSourceName] = useState("");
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
  const isTripleStack =
    activeSpec.specialFeature === "upsc-triple-sign" &&
    tripleSignMode === "stack";

  // Signature & Thumb Impression Auto Paper Whitening state
  const isCustomSpec = Boolean(
    activeSpec.id === CUSTOM_PRESET_ID && customConfig && onCustomConfigChange
  );
  const lowerDoc = activeSpec.docType.toLowerCase();
  const lowerId = String(activeSpec.id || "").toLowerCase();
  const lowerSlug = String(activeSpec.slug || "").toLowerCase();
  const isThumbOrFinger =
    lowerDoc.includes("thumb") ||
    lowerDoc.includes("finger") ||
    lowerId.includes("thumb") ||
    lowerSlug.includes("thumb") ||
    lowerDoc.includes("declaration");
  const isSignaturePreset =
    lowerDoc.includes("signature") ||
    lowerDoc.includes("sign") ||
    lowerId.includes("sign") ||
    lowerSlug.includes("sign");
  const isAutoWhitenPreset =
    !isCustomSpec && (isSignaturePreset || isThumbOrFinger);
  const isPhotoPreset = !isCustomSpec && !isAutoWhitenPreset;
  const isChalkSlatePreset = activeSpec.specialFeature === "iaf-chalk-slate";
  const canShowCleanBg = isAutoWhitenPreset || isCustomSpec;
  const canShowNameDate =
    (isPhotoPreset || isCustomSpec) && !isTripleStack && !isChalkSlatePreset;
  const hasStrictMinFloor = Boolean(
    activeSpec.strictMinFloor || activeSpec.minKB >= 30
  );

  const handleCustomField = (field, value) => {
    if (!onCustomConfigChange || !customConfig) return;
    onCustomConfigChange({
      ...customConfig,
      [field]: value,
    });
  };

  const [isWhitened, setIsWhitened] = useState(isAutoWhitenPreset);
  const [showOriginal, setShowOriginal] = useState(false);
  const [cleanerMode, setCleanerMode] = useState(
    isThumbOrFinger ? "thumb" : "signature"
  );
  const [inkThreshold, setInkThreshold] = useState(72); // 40% - 90%, default 72%
  const [ridgeSensitivity, setRidgeSensitivity] = useState(50); // 10 - 100, default 50
  const [chalkSlateEnabled, setChalkSlateEnabled] = useState(isChalkSlatePreset);
  const [cameraOpen, setCameraOpen] = useState(false);

  // Name & Date of Photo (DOP) strip state — OFF by default (progressive disclosure)
  const [nameDateEnabled, setNameDateEnabled] = useState(false);
  const [autoEnabledNote, setAutoEnabledNote] = useState(
    Boolean(isPhotoPreset && activeSpec.autoEnableNameDate)
  );
  const [candidateName, setCandidateName] = useState("");
  const [photoDate, setPhotoDate] = useState(getTodayFormatted);

  // Tooltip toggle for mobile tap + desktop hover
  const [showFilenameTip, setShowFilenameTip] = useState(false);

  // Output processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputResult, setOutputResult] = useState(null);

  // Sync preset-driven defaults when user switches exam preset or document sub-tab
  useEffect(() => {
    const doc = activeSpec.docType.toLowerCase();
    const pid = String(activeSpec.id || "").toLowerCase();
    const pslug = String(activeSpec.slug || "").toLowerCase();
    const thumbMatch =
      doc.includes("thumb") ||
      doc.includes("finger") ||
      pid.includes("thumb") ||
      pslug.includes("thumb") ||
      doc.includes("declaration");
    const sigMatch =
      doc.includes("signature") ||
      doc.includes("sign") ||
      pid.includes("sign") ||
      pslug.includes("sign");
    const autoWhiten = activeSpec.id !== CUSTOM_PRESET_ID && (sigMatch || thumbMatch);
    const isPhoto = !autoWhiten;
    const shouldAutoEnableNameDate = Boolean(
      isPhoto && activeSpec.autoEnableNameDate
    );

    setNameDateEnabled(false);
    setAutoEnabledNote(shouldAutoEnableNameDate);
    if (activeSpec.specialFeature === "upsc-face-guide") {
      setShowFaceGuide(true);
    }
    if (activeSpec.specialFeature === "upsc-triple-sign") {
      setTripleSignMode("stack");
    }
    setIsWhitened(autoWhiten);
    setShowOriginal(false);
    setCleanerMode(thumbMatch ? "thumb" : "signature");
    setChalkSlateEnabled(activeSpec.specialFeature === "iaf-chalk-slate");
    setInkThreshold(72);
    setRidgeSensitivity(50);
    setUploadError(null);
    setCroppedAreaPixels(null);
    setOutputResult(null);
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSourceName("");
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  }, [
    activeSpec.id,
    activeSpec.slug,
    activeSpec.docType,
    activeSpec.autoEnableNameDate,
    activeSpec.specialFeature,
  ]);

  const autoEstimateThresholdFromUrl = useCallback(async (imgUrl) => {
    try {
      const img = await loadImage(imgUrl);
      const sampleCanvas = document.createElement("canvas");
      const scale = Math.min(1, 400 / Math.max(img.width, img.height));
      sampleCanvas.width = Math.max(1, Math.round(img.width * scale));
      sampleCanvas.height = Math.max(1, Math.round(img.height * scale));
      const sCtx = sampleCanvas.getContext("2d");
      sCtx.drawImage(img, 0, 0, sampleCanvas.width, sampleCanvas.height);
      const est = estimateOptimalThreshold(sampleCanvas);
      setInkThreshold(Math.round(est * 100));
    } catch {
      setInkThreshold(72);
    }
  }, []);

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

  // Effective crop aspect ratio
  const cropAspect = useMemo(() => {
    if (isTripleStack) {
      // Single signature slot ratio inside the 500x500 stacked triple canvas
      return 3.4;
    }
    if (canShowNameDate && nameDateEnabled) {
      const stripH = getNameDateStripHeight(activeSpec.heightPx);
      const photoH = Math.max(1, activeSpec.heightPx - stripH);
      return activeSpec.widthPx / photoH;
    }
    return activeSpec.widthPx / activeSpec.heightPx;
  }, [
    isTripleStack,
    canShowNameDate,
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
      const check = validateImageFile(file);
      if (!check.valid) {
        setUploadError(check.error);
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
      setShowOriginal(false);
      if (isAutoWhitenPreset) {
        setIsWhitened(true);
        if (!isThumbOrFinger) {
          autoEstimateThresholdFromUrl(nextUrl);
        }
      } else {
        setIsWhitened(false);
      }
    },
    [sourceUrl, isAutoWhitenPreset, isThumbOrFinger, autoEstimateThresholdFromUrl]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  // Support Ctrl+V / Cmd+V image paste directly into the active workspace
  useEffect(() => {
    if (activeSpec.specialFeature === "upsssc-hindi-sign") return undefined;
    const handlePaste = (e) => {
      const files = e.clipboardData?.files;
      let pastedImage = files && files.length > 0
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
  }, [activeSpec.specialFeature, handleFile]);

  const smartFilename = useMemo(
    () =>
      getSmartFilename(
        activeSpec,
        activeSpec.widthPx,
        activeSpec.heightPx,
        activeSpec.format || "jpg"
      ),
    [activeSpec]
  );

  const cleanExamLabel =
    String(activeSpec.exam || "")
      .replace(/\s*\([^)]*\)/g, "")
      .trim() || activeSpec.exam;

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
          nameDate: canShowNameDate && nameDateEnabled
            ? {
                enabled: true,
                candidateName,
                photoDate,
              }
            : null,
          chalkSlate: isChalkSlatePreset && chalkSlateEnabled
            ? {
                enabled: true,
                candidateName,
                photoDate,
              }
            : null,
          cleanSignature:
            canShowCleanBg && isWhitened
              ? {
                  enabled: true,
                  mode: isThumbOrFinger ? "thumb" : cleanerMode,
                  threshold: inkThreshold / 100,
                  contrast: 1.3,
                  ridgeSensitivity,
                }
              : null,
        });

        const compressed = await compressCanvasToSpec(canvas, {
          dpi: activeSpec.dpi,
          minKB: activeSpec.minKB,
          maxKB: activeSpec.maxKB,
          targetKB: activeSpec.targetKB,
          strictMinFloor: Boolean(activeSpec.strictMinFloor || activeSpec.minKB >= 20),
        });

        let originalPreviewUrl = null;
        if (isAutoWhitenPreset && canShowCleanBg && isWhitened) {
          const rawCanvas = renderTargetCanvas({
            image: img,
            cropPixels: croppedAreaPixels,
            rotation,
            widthPx: activeSpec.widthPx,
            heightPx: activeSpec.heightPx,
            tripleSignStack: isTripleStack,
            nameDate: canShowNameDate && nameDateEnabled
              ? {
                  enabled: true,
                  candidateName,
                  photoDate,
                }
              : null,
            chalkSlate: isChalkSlatePreset && chalkSlateEnabled
              ? {
                  enabled: true,
                  candidateName,
                  photoDate,
                }
              : null,
            cleanSignature: null,
          });
          originalPreviewUrl = rawCanvas.toDataURL("image/png");
        }

        if (cancelled) return;

        const previewUrl = URL.createObjectURL(compressed.blob);
        if (previousOutputUrlRef.current) {
          URL.revokeObjectURL(previousOutputUrlRef.current);
        }
        previousOutputUrlRef.current = previewUrl;

        const resultObj = {
          url: previewUrl,
          originalPreviewUrl,
          ...compressed,
        };
        setOutputResult(resultObj);

        const actualFilename = formatExportFilename(
          activeSpec,
          compressed.sizeKB,
          activeSpec.widthPx,
          activeSpec.heightPx,
          activeSpec.format || "jpg"
        );

        if (onProcessedOutput) {
          onProcessedOutput({
            key: activeSpec.id,
            id: activeSpec.id,
            exam: activeSpec.exam,
            docType: activeSpec.docType,
            widthPx: activeSpec.widthPx,
            heightPx: activeSpec.heightPx,
            dpi: activeSpec.dpi,
            minKB: activeSpec.minKB,
            maxKB: activeSpec.maxKB,
            filename: actualFilename,
            blob: compressed.blob,
            sizeKB: compressed.sizeKB,
            isValid: compressed.isValid,
            status: compressed.status,
          });
        }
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
    canShowNameDate,
    nameDateEnabled,
    isChalkSlatePreset,
    chalkSlateEnabled,
    candidateName,
    photoDate,
    canShowCleanBg,
    isWhitened,
    isThumbOrFinger,
    cleanerMode,
    inkThreshold,
    ridgeSensitivity,
    activeSpec.strictMinFloor,
    activeSpec.exam,
    activeSpec.docType,
    activeSpec.autoFilename,
    onProcessedOutput,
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
          className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-amber-200/80 text-amber-900">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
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
      <div className={embedded ? "p-5 sm:p-6" : "rounded-xl border border-slate-200 bg-white p-5 sm:p-6"}>
        <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="resizer-workspace-heading"
              className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 sm:text-xl"
            >
              {isCustomSpec && (
                <SlidersHorizontal className="h-5 w-5 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{t.cropFormatHeading}</span>
            </h2>
            <p className="mt-1 text-xs font-semibold text-indigo-700 sm:text-sm">
              {activeSpec.exam} — {activeSpec.docType}
            </p>
            {!embedded && (
              <p className="mt-1 text-xs font-medium text-slate-500">
                Verified for 2026–27 Guidelines • Updated Dec 2026
              </p>
            )}
            {hasStrictMinFloor && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/35 bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <span>
                  Strict Minimum Floor Enforced: Output never compresses below{" "}
                  {activeSpec.minKB} KB
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onChangeExam && (
              <button
                type="button"
                onClick={onChangeExam}
                className="inline-flex w-fit items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
              >
                <span>← Change Exam</span>
              </button>
            )}
            {(isPhotoPreset || isChalkSlatePreset || isCustomSpec) &&
              !isTripleStack && (
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
                >
                  <Camera className="h-3.5 w-3.5 shrink-0 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
                  <span>{t.takePhotoGuide}</span>
                </button>
              )}

            {sourceUrl && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
              >
                <Upload className="h-4 w-4 shrink-0 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
                <span>Change Image</span>
              </button>
            )}
          </div>
        </div>

        {/* Custom Size Unified Controls (immediately above toggles & dropzone) */}
        {isCustomSpec && (
          <div className="border-b border-slate-200 py-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                Custom Dimensions, KB Bounds &amp; Output Filename
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 font-mono tabular-nums text-[11px] font-semibold text-slate-700">
                  {activeSpec.widthPx} × {activeSpec.heightPx} px • {activeSpec.dpi} DPI • {activeSpec.minKB}–{activeSpec.maxKB} KB • JPG
                </span>
                <CopyButton
                  label="Copy Specs"
                  text={`Custom Size: ${activeSpec.widthPx}x${activeSpec.heightPx} px, ${activeSpec.dpi} DPI, ${activeSpec.minKB}-${activeSpec.maxKB} KB (JPG)`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              <div>
                <label
                  htmlFor="custom-width"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Width
                </label>
                <input
                  id="custom-width"
                  type="number"
                  min="1"
                  step="any"
                  value={customConfig.width}
                  onChange={(e) => handleCustomField("width", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono tabular-nums text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-height"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Height
                </label>
                <input
                  id="custom-height"
                  type="number"
                  min="1"
                  step="any"
                  value={customConfig.height}
                  onChange={(e) => handleCustomField("height", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono tabular-nums text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-unit"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Unit
                </label>
                <select
                  id="custom-unit"
                  value={customConfig.unit}
                  onChange={(e) => handleCustomField("unit", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                >
                  <option value="px">px</option>
                  <option value="cm">cm</option>
                  <option value="mm">mm</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="custom-dpi"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  DPI
                </label>
                <input
                  id="custom-dpi"
                  type="number"
                  min="72"
                  max="600"
                  value={customConfig.dpi}
                  onChange={(e) => handleCustomField("dpi", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono tabular-nums text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-min-kb"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Min KB
                </label>
                <input
                  id="custom-min-kb"
                  type="number"
                  min="1"
                  value={customConfig.minKB}
                  onChange={(e) => handleCustomField("minKB", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono tabular-nums text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-max-kb"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Max KB
                </label>
                <input
                  id="custom-max-kb"
                  type="number"
                  min="2"
                  value={customConfig.maxKB}
                  onChange={(e) => handleCustomField("maxKB", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono tabular-nums text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
              <div className="col-span-2 sm:col-span-2 lg:col-span-1">
                <label
                  htmlFor="custom-filename"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Filename
                </label>
                <input
                  id="custom-filename"
                  type="text"
                  value={customConfig.filename || "custom-resized.jpg"}
                  onChange={(e) => handleCustomField("filename", e.target.value)}
                  placeholder="custom-resized.jpg"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/bmp,image/heic,image/heif"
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
            className="mt-4 rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {uploadError}
          </div>
        )}

        {/* UPSC Triple Signature Helper Switcher */}
        {activeSpec.specialFeature === "upsc-triple-sign" && (
          <div className="border-b border-slate-200 py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <Layers
                  className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    UPSC Triple Signature Canvas Helper
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Upload one clean signature to auto-stack it 3× vertically, or
                    crop a pre-signed triple sheet.
                  </p>
                </div>
              </div>

              <div
                className="inline-flex rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5"
                role="group"
                aria-label="UPSC Triple Signature mode"
              >
                <button
                  type="button"
                  onClick={() => setTripleSignMode("stack")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    tripleSignMode === "stack"
                      ? "border border-indigo-200 bg-indigo-50 text-indigo-700"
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
                      ? "border border-indigo-200 bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Crop Triple Sheet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Paper Whitening Controls: Auto-Whitening + Show Original (Signature/Thumb) OR Optional Toggle (Custom) */}
        {isAutoWhitenPreset ? (
          <div className="border-b border-slate-200 py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <SlidersHorizontal
                  className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900">
                    Auto Paper Whitening{" "}
                    <span className="ml-1 inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      Auto-Applied on Upload
                    </span>
                  </span>
                  <p className="text-[11px] text-slate-600">
                    {isThumbOrFinger
                      ? "Turns yellow/gray paper shadows to pure #FFFFFF while keeping blue/black biometric ink ridges sharp."
                      : "Automatically cleans paper shadows and lines to pure #FFFFFF with crisp dark ink."}
                  </p>
                </div>
              </div>

              <span className="text-[11px] font-medium text-slate-600">
                Drag slider below preview to compare Whitened vs Original
              </span>
            </div>

            <div className="mt-3 pt-2">
              {isThumbOrFinger ? (
                <div className="flex flex-1 items-center gap-3">
                  <label
                    htmlFor="ridge-sensitivity-slider"
                    className="shrink-0 text-xs font-semibold text-slate-700"
                  >
                    Ink Ridge Sensitivity
                  </label>
                  <input
                    id="ridge-sensitivity-slider"
                    type="range"
                    min={10}
                    max={100}
                    step={1}
                    value={ridgeSensitivity}
                    aria-label="Ink Ridge Sensitivity"
                    onChange={(e) => setRidgeSensitivity(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
                  />
                  <span className="w-10 text-right font-mono text-xs font-bold text-indigo-700">
                    {ridgeSensitivity}
                  </span>
                </div>
              ) : (
                <div className="flex flex-1 items-center gap-3">
                  <label
                    htmlFor="ink-threshold-slider"
                    className="shrink-0 text-xs font-semibold text-slate-700"
                  >
                    Whitening Threshold
                  </label>
                  <input
                    id="ink-threshold-slider"
                    type="range"
                    min={40}
                    max={90}
                    step={1}
                    value={inkThreshold}
                    aria-label="Whitening Threshold"
                    onChange={(e) => setInkThreshold(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
                  />
                  <span className="w-10 text-right font-mono text-xs font-bold text-indigo-700">
                    {inkThreshold}%
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          isCustomSpec && (
            <div className="border-b border-slate-200 py-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2">
                  <SlidersHorizontal
                    className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900">
                      {t.cleanWhiteBg}
                    </span>
                    <p className="text-[11px] text-slate-600">
                      {t.cleanWhiteBgSub}
                    </p>
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                  <input
                    type="checkbox"
                    checked={isWhitened}
                    onChange={(e) => setIsWhitened(e.target.checked)}
                    className="h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    {isWhitened ? "Enabled" : "Off"}
                  </span>
                </label>
              </div>

              {isWhitened && (
                <div className="mt-3 border-t border-slate-200 pt-3">
                  <div className="flex flex-1 items-center gap-3">
                    <label
                      htmlFor="ink-threshold-slider"
                      className="shrink-0 text-xs font-semibold text-slate-700"
                    >
                      Whitening Threshold
                    </label>
                    <input
                      id="ink-threshold-slider"
                      type="range"
                      min={40}
                      max={90}
                      step={1}
                      value={inkThreshold}
                      aria-label="Whitening Threshold"
                      onChange={(e) => setInkThreshold(Number(e.target.value))}
                      className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
                    />
                    <span className="w-10 text-right font-mono text-xs font-bold text-indigo-700">
                      {inkThreshold}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          )
        )}

        {/* Name & Date of Photo (DOP) Controls — Photograph & Custom views */}
        {canShowNameDate && (
          <div className="border-b border-slate-200 py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Type
                  className="h-4 w-4 shrink-0 text-indigo-600"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {t.addNameDate}
                    </span>
                    {autoEnabledNote && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        <Sparkles className="h-3 w-3 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
                        Recommended by this exam
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Renders a crisp white slate strip at the bottom of your photograph with centered black Name &amp; DOP text.
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={nameDateEnabled}
                  onChange={(e) => setNameDateEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-700">
                  {nameDateEnabled ? "Enabled" : "Off"}
                </span>
              </label>
            </div>

            {nameDateEnabled && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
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
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline"
                      >
                        <Languages className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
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
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="photo-date-input"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Date of Photo (DOP)
                  </label>
                  <input
                    id="photo-date-input"
                    type="text"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    placeholder="DOP: DD-MM-YYYY"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* IAF Agniveervayu / Navy Digital Chalk Slate Photo Generator */}
        {isChalkSlatePreset && (
          <div className="border-b border-slate-200 py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Sparkles
                  className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Digital Black Chalk Slate Generator (Chest Overlay)
                    </span>
                    <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      White Chalk Lettering
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Automatically overlays a black chest slate across your lower torso with CAPITAL candidate name &amp; DOP in white chalk.
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={chalkSlateEnabled}
                  onChange={(e) => setChalkSlateEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-800">
                  {chalkSlateEnabled ? "Enabled" : "Off"}
                </span>
              </label>
            </div>

            {chalkSlateEnabled && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="slate-candidate-name"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Candidate Name (Auto-UPPERCASE Chalk)
                  </label>
                  <input
                    id="slate-candidate-name"
                    type="text"
                    value={candidateName}
                    onChange={(e) =>
                      setCandidateName(e.target.value.toUpperCase())
                    }
                    placeholder="e.g. VIKRAM SINGH RATHORE"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold uppercase text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="slate-photo-date"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Date of Photo (DOP)
                  </label>
                  <input
                    id="slate-photo-date"
                    type="text"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value.toUpperCase())}
                    placeholder="DOP: DD-MM-YYYY"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold uppercase text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Single-Line Compact Spec Pill Bar (official presets only) */}
        {!isCustomSpec && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-4 py-1.5 font-mono text-xs font-medium text-slate-700 tabular-nums sm:text-sm">
              <span>
                {activeSpec.widthPx} × {activeSpec.heightPx} px
              </span>
              <span aria-hidden="true" className="text-slate-400">
                •
              </span>
              <span>{activeSpec.dpi} DPI</span>
              <span aria-hidden="true" className="text-slate-400">
                •
              </span>
              <span>
                {activeSpec.minKB > 0
                  ? `${activeSpec.minKB}–${activeSpec.maxKB} KB`
                  : `Under ${activeSpec.maxKB} KB`}
              </span>
              <span aria-hidden="true" className="text-slate-400">
                •
              </span>
              <span className="uppercase">{activeSpec.format || "JPG"}</span>
            </div>
            <CopyButton
              label="Copy Specs"
              ariaLabel={`Copy ${cleanExamLabel} ${activeSpec.docType} specifications`}
              text={`${cleanExamLabel} ${activeSpec.docType}: ${activeSpec.widthPx}x${activeSpec.heightPx} px, ${activeSpec.dpi} DPI, ${
                activeSpec.minKB > 0
                  ? `${activeSpec.minKB}-${activeSpec.maxKB} KB`
                  : `Under ${activeSpec.maxKB} KB`
              } (${(activeSpec.format || "JPG").toUpperCase()})`}
            />
          </div>
        )}

        {/* Dropzone OR Active Cropper + Live Output Grid */}
        {!sourceUrl ? (
          <div className={isCustomSpec ? "mt-5" : "mt-4"}>
            <SmallpdfDropzone
              accent="rose"
              ctaText={t.chooseFile}
              dropHint={
                isThumbOrFinger && lang === "en"
                  ? "Drop your thumb or finger impression here — or paste (Ctrl+V) directly"
                  : t.dropText
              }
              sampleActionLabel={
                isAutoWhitenPreset
                  ? "No signature handy? Try with a sample signature"
                  : "No photo handy? Try with a sample photo"
              }
              onSampleClick={() => {
                const sampleKind =
                  isThumbOrFinger && !isSignaturePreset
                    ? "thumb"
                    : isAutoWhitenPreset
                      ? "signature"
                      : "photo";
                createSampleFile(sampleKind)
                  .then((f) => handleFile(f))
                  .catch((err) => setUploadError(err.message));
              }}
              supportText={`Supports JPG, PNG, WebP up to 25 MB • Fits ${activeSpec.widthPx}×${activeSpec.heightPx} px (${activeSpec.minKB}–${activeSpec.maxKB} KB)`}
              onClick={() => fileInputRef.current?.click()}
              onFiles={(file) => handleFile(file)}
            >
              {(isPhotoPreset || isChalkSlatePreset || isCustomSpec) &&
                !isTripleStack && (
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
                  >
                    <Camera className="h-4 w-4 shrink-0 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
                    <span>{t.takePhotoGuide}</span>
                  </button>
                )}
            </SmallpdfDropzone>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Interactive Cropper */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-slate-600">
                  Source: <span className="text-slate-900">{sourceName}</span>
                </span>

                {activeSpec.specialFeature === "upsc-face-guide" && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-700 select-none">
                    <input
                      type="checkbox"
                      checked={showFaceGuide}
                      onChange={(e) => setShowFaceGuide(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-indigo-400 text-indigo-600"
                    />
                    <Eye className="h-3.5 w-3.5 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
                    <span>75% Face Guide</span>
                  </label>
                )}
              </div>

              {/* Cropper Viewport */}
              <div
                ref={cropContainerRef}
                className="relative h-80 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 sm:h-96"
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
                    className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
                  />
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                    className="rounded border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-right font-mono tabular-nums text-xs text-slate-600">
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
            <div className="flex flex-col justify-between border-t border-slate-200 pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:border-slate-200 lg:pt-0 lg:pl-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                    {isAutoWhitenPreset && showOriginal
                      ? "Original Uploaded Preview"
                      : "Processed Output Preview"}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-700">
                    {activeSpec.widthPx}×{activeSpec.heightPx} px
                  </span>
                </div>

                {/* Output Image Stage */}
                {isAutoWhitenPreset && outputResult ? (
                  <div className="mt-3">
                    <BeforeAfterSplitPreview
                      whitenedUrl={outputResult.url}
                      originalUrl={outputResult.originalPreviewUrl || sourceUrl}
                      alt={`${activeSpec.exam} ${activeSpec.docType}`}
                      heightClass="h-56"
                      onFullOriginalChange={(full) => setShowOriginal(full)}
                    />
                  </div>
                ) : (
                  <div className="mt-3 flex min-h-56 flex-col items-center justify-center rounded-lg border border-slate-200 bg-white p-4">
                    {outputResult ? (
                      <img
                        src={outputResult.url}
                        alt={`Processed ${activeSpec.exam} ${activeSpec.docType}`}
                        className="max-h-60 max-w-full rounded border border-slate-200 object-contain"
                      />
                    ) : (
                      <span className="text-xs text-slate-600">
                        Rendering preview...
                      </span>
                    )}
                  </div>
                )}

                {/* Validation Badge */}
                <div className="mt-3">
                  {isProcessing ? (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-slate-700">
                      <span>Optimizing KB size locally...</span>
                    </div>
                  ) : outputResult ? (
                    <FormAcceptanceCard
                      targetLabel={`${activeSpec.exam} ${activeSpec.docType}: ${activeSpec.widthPx}×${activeSpec.heightPx} px, ${activeSpec.minKB}–${activeSpec.maxKB} KB`}
                      isValid={outputResult.isValid}
                      rangeBounds={{
                        minKB: activeSpec.minKB,
                        maxKB: activeSpec.maxKB,
                        sizeKB: outputResult.sizeKB,
                        status: outputResult.status,
                      }}
                      resultLabel={
                        outputResult.status === "safe"
                          ? isCustomSpec
                            ? `Ready to upload — ${outputResult.sizeKB} KB (fits your ${activeSpec.minKB}–${activeSpec.maxKB} KB target)`
                            : `Ready to upload — ${outputResult.sizeKB} KB (fits ${cleanExamLabel}'s ${activeSpec.minKB}–${activeSpec.maxKB} KB limit)`
                          : outputResult.status === "too_low"
                            ? `Too small — ${outputResult.sizeKB} KB (portal requires at least ${activeSpec.minKB} KB)`
                            : `Too large — ${outputResult.sizeKB} KB (must be under ${activeSpec.maxKB} KB)`
                      }
                      metaLine={`${activeSpec.dpi} DPI JFIF • JPEG Quality ${Math.round(outputResult.quality * 100)}%${
                        outputResult.wasPadded
                          ? " • Non-destructive JPEG metadata padding applied for strict min KB"
                          : ""
                      }`}
                    />
                  ) : null}
                </div>
              </div>

              {/* Auto-Filename Info + Download Button */}
              <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4">
                <div className="relative flex items-center justify-between border-b border-slate-200 pb-2.5 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600">
                    <span>Download as</span>
                    <button
                      type="button"
                      onClick={() => setShowFilenameTip((v) => !v)}
                      onMouseEnter={() => setShowFilenameTip(true)}
                      onMouseLeave={() => setShowFilenameTip(false)}
                      aria-label="Why is this filename auto-set?"
                      title={filenameTooltip}
                      className="rounded-full text-slate-600 hover:text-indigo-600 focus:text-indigo-600 focus:outline-none"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                    </button>
                  </span>
                  <code className="rounded border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-mono font-bold text-slate-900">
                    {outputResult
                      ? formatExportFilename(
                          activeSpec,
                          outputResult.sizeKB,
                          activeSpec.widthPx,
                          activeSpec.heightPx,
                          activeSpec.format || "jpg"
                        )
                      : smartFilename}
                  </code>

                  {showFilenameTip && (
                    <div
                      role="tooltip"
                      className="absolute right-0 bottom-full left-0 z-20 mb-2 rounded-lg border border-slate-700 bg-slate-900 p-3 text-[11px] leading-relaxed text-white"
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

                {outputResult ? (() => {
                  const exportFilename = formatExportFilename(
                    activeSpec,
                    outputResult.sizeKB,
                    activeSpec.widthPx,
                    activeSpec.heightPx,
                    activeSpec.format || "jpg"
                  );
                  return (
                    <a
                      href={outputResult.url}
                      download={exportFilename}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D97706] px-5 py-3.5 font-mono tabular-nums text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#B45309] sm:text-sm"
                    >
                      <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="truncate">
                        {lang === "hi"
                          ? `${t.downloadBtn} (${exportFilename})`
                          : `Download ${exportFilename}`}
                      </span>
                    </a>
                  );
                })() : (
                  <button
                    type="button"
                    disabled
                    className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-slate-200 px-5 py-3.5 font-mono tabular-nums text-xs font-bold text-slate-500 sm:text-sm"
                  >
                    <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    <span className="truncate">
                      {lang === "hi"
                        ? `${t.downloadBtn} (${smartFilename})`
                        : `Download ${smartFilename}`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      )}

      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => handleFile(file)}
      />
    </section>
  );
}
