import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import JSZip from "jszip";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Circle,
  Download,
  FileArchive,
  FileCheck2,
  FileText,
  Hand,
  Layers,
  Lock,
  PenTool,
  Sparkles,
} from "lucide-react";
import {
  getExamGroupPresets,
  getExamPdfConfig,
  getPortalNotice,
  getPortalUrl,
} from "../data/examPresets";
import PhotoSignatureResizer from "./PhotoSignatureResizer";

const BpscKitTab = lazy(() => import("./BpscKitTab"));
const CompressPdfTool = lazy(() => import("./pdf/CompressPdfTool"));

function WorkspaceToolFallback({ label = "Loading workspace tool..." }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-slate-200/70 bg-white p-6 text-xs font-medium text-slate-500 shadow-xs">
      {label}
    </div>
  );
}

function getTabMeta(docType = "") {
  const lower = docType.toLowerCase();
  if (lower.includes("thumb") || lower.includes("finger")) {
    return {
      icon: Hand,
      emoji: "🖐️",
      accent: "text-amber-600",
    };
  }
  if (lower.includes("signature")) {
    return {
      icon: PenTool,
      emoji: "✍️",
      accent: "text-indigo-600",
    };
  }
  if (lower.includes("declaration")) {
    return {
      icon: FileText,
      emoji: "📝",
      accent: "text-indigo-600",
    };
  }
  return {
    icon: Camera,
    emoji: "📷",
    accent: "text-blue-600",
  };
}

function sanitizeExamToken(exam = "Exam") {
  const short = exam.split("(")[0].trim() || exam;
  return short
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function buildZipFilename(exam, doc) {
  const examToken = sanitizeExamToken(exam);
  if (doc.id === "bpsc-photo") {
    return `BPSC_Photo_${doc.widthPx}x${doc.heightPx}.jpg`;
  }
  if (doc.id === "bpsc-eng-sign") return "BPSC_Sign_English.jpg";
  if (doc.id === "bpsc-hin-sign") return "BPSC_Sign_Hindi.jpg";
  if (doc.key === "pdf") {
    return doc.filename?.toLowerCase().endsWith(".pdf")
      ? `${examToken}_${doc.filename}`
      : `${examToken}_Certificate.pdf`;
  }

  // Keep strict portal filenames exact when required (NTA JEE, UPSC OTR)
  const strictNames = new Set([
    "Photograph.jpg",
    "Signature.jpg",
    "photo.jpg",
    "signature.jpg",
  ]);
  if (strictNames.has(doc.filename)) {
    return doc.filename;
  }

  const cleanDoc = (doc.docType || "Doc")
    .replace(/\([^)]*\)/g, "")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return `${examToken}_${cleanDoc}_${doc.widthPx}x${doc.heightPx}.jpg`;
}

export default function ExamWorkspace({
  exam,
  category = "",
  activePresetId = null,
  initialMode = "preset", // "preset" | "pdf" | "bpsc-kit"
  inPlace = false,
  showChangeExam = false,
  onChangeExam = null,
  onOpenHindiHelper,
}) {
  const presets = useMemo(() => getExamGroupPresets(exam), [exam]);
  const livePhotoPreset = useMemo(
    () => presets.find((p) => p.livePhotoOnly) || null,
    [presets]
  );
  const isLivePhotoExam = Boolean(livePhotoPreset);
  const visiblePresets = useMemo(
    () => presets.filter((p) => !p.livePhotoOnly),
    [presets]
  );
  const pdfConfig = useMemo(
    () => getExamPdfConfig(exam, category),
    [exam, category]
  );
  const isBpsc = exam.startsWith("BPSC");
  const portalUrl = useMemo(
    () => getPortalUrl(exam, category),
    [exam, category]
  );
  const portalNotice = useMemo(
    () =>
      presets.find((p) => !p.livePhotoOnly && p.portalNotice)?.portalNotice ||
      getPortalNotice(exam),
    [presets, exam]
  );
  const verifiedYear = presets[0]?.verifiedYear || "2026/2027";

  const [mode, setMode] = useState(initialMode);
  const [localPresetId, setLocalPresetId] = useState(() => {
    const valid = visiblePresets.find((p) => p.id === activePresetId);
    return valid?.id || visiblePresets[0]?.id || null;
  });
  const [formattedDocs, setFormattedDocs] = useState({});
  const [isZipping, setIsZipping] = useState(false);

  // Reset tracked multi-document bundle only when switching to a different exam
  useEffect(() => {
    setFormattedDocs({});
  }, [exam]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, exam, activePresetId]);

  useEffect(() => {
    const valid = visiblePresets.find((p) => p.id === activePresetId);
    if (valid) {
      setLocalPresetId(valid.id);
    } else if (visiblePresets[0]?.id) {
      setLocalPresetId(visiblePresets[0].id);
    }
  }, [activePresetId, visiblePresets]);

  const currentPreset = useMemo(() => {
    const targetId = inPlace ? localPresetId : activePresetId || localPresetId;
    return (
      visiblePresets.find((p) => p.id === targetId) ||
      visiblePresets[0] ||
      null
    );
  }, [inPlace, localPresetId, activePresetId, visiblePresets]);

  const handleSelectPresetTab = (preset) => {
    setLocalPresetId(preset.id);
    setMode("preset");
  };

  const handleTrackOutput = useCallback((doc) => {
    if (!doc?.key || !doc?.blob) return;
    setFormattedDocs((prev) => ({
      ...prev,
      [doc.key]: doc,
    }));
  }, []);

  const expectedItems = useMemo(() => {
    const items = visiblePresets.map((p) => ({
      key: p.id,
      label: p.docType,
      spec: `${p.widthPx}×${p.heightPx} px`,
      ready: formattedDocs[p.id] || null,
    }));
    items.push({
      key: "pdf",
      label: pdfConfig.tabLabel,
      spec: pdfConfig.badge,
      ready: formattedDocs.pdf || null,
    });
    return items;
  }, [visiblePresets, pdfConfig, formattedDocs]);

  const readyDocs = useMemo(
    () => Object.values(formattedDocs).filter((d) => Boolean(d?.blob)),
    [formattedDocs]
  );
  const readyCount = readyDocs.length;
  const totalExpectedDocs = expectedItems.length;
  const shortExamName = exam.split("(")[0].trim() || exam;
  const zipFilename = `${sanitizeExamToken(exam)}_SarkariFormat_Pack.zip`;

  const handleDownloadZipPack = async () => {
    if (readyDocs.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const summaryLines = [
        "==========================================================",
        `SarkariFormat — Official ${exam} Document Compliance Summary`,
        `Official Portal: ${portalUrl}`,
        `Generated: ${new Date().toLocaleString("en-IN")}`,
        "100% Client-Side Processed (Zero Files Uploaded)",
        "==========================================================",
        "",
        "Formatted Documents Included:",
        "",
      ];

      const usedNames = new Set();
      for (const doc of readyDocs) {
        let entryName = buildZipFilename(exam, doc);
        if (usedNames.has(entryName)) {
          const extIdx = entryName.lastIndexOf(".");
          const base = extIdx >= 0 ? entryName.slice(0, extIdx) : entryName;
          const ext = extIdx >= 0 ? entryName.slice(extIdx) : "";
          entryName = `${base}_${doc.key}${ext}`;
        }
        usedNames.add(entryName);
        zip.file(entryName, doc.blob);

        const dims =
          doc.widthPx && doc.heightPx
            ? `${doc.widthPx}×${doc.heightPx} px`
            : "A4 PDF";
        const bounds = `${doc.minKB}–${doc.maxKB} KB`;
        summaryLines.push(
          `- ${entryName} | ${doc.docType} | ${dims} @ ${doc.dpi || 200} DPI | ${doc.sizeKB} KB (Limit: ${bounds}) | ${doc.isValid ? "COMPLIANT" : "CHECK BOUNDS"}`
        );
      }

      summaryLines.push("");
      summaryLines.push(
        "Tip: Verify exact upload preview inside the official exam portal before final submission."
      );
      zip.file("COMPLIANCE_SUMMARY.txt", summaryLines.join("\n"));

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = zipFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <section
      aria-label={`${exam} multi-document workspace`}
      className="space-y-4"
    >
      {/* Exam Document Switcher Bar */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-2.5 border-b border-slate-100 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>{exam} Document Suite</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                <span>Verified {verifiedYear}</span>
              </span>
              {mode === "preset" && currentPreset && (
                <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-0.5 font-mono text-[11px] font-bold text-indigo-900">
                  {currentPreset.widthPx} × {currentPreset.heightPx} px •{" "}
                  {currentPreset.dpi} DPI • {currentPreset.minKB}–
                  {currentPreset.maxKB} KB • JPG
                </span>
              )}
              {mode === "pdf" && (
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                  {pdfConfig.badge} • PDF
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Switch between official {exam} upload requirements below — all specs pre-locked for{" "}
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-indigo-700 hover:underline"
              >
                {portalUrl.replace(/^https?:\/\//, "")}
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showChangeExam &&
              (onChangeExam ? (
                <button
                  type="button"
                  onClick={onChangeExam}
                  className="inline-flex w-fit items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  <span>← Change Exam</span>
                </button>
              ) : (
                <Link
                  to="/"
                  className="inline-flex w-fit items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  <span>← Change Exam</span>
                </Link>
              ))}
            <span className="inline-flex w-fit items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>100% Client-Side</span>
            </span>
          </div>
        </div>

        {/* Live Webcam Photo Required Banner (removes uploadable Photograph section) */}
        {isLivePhotoExam ? (
          <div
            role="alert"
            aria-label={`${exam} live webcam photo requirement`}
            className="mt-3.5 flex items-start gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 shadow-2xs sm:text-sm"
          >
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-bold text-amber-950">
                ⚠️ Live Webcam Photo Required: This portal captures your photo live during registration. Do not upload a photo file—proceed directly to your Signature or Document requirements below.
              </p>
            </div>
          </div>
        ) : (
          portalNotice && (
            <div
              role="note"
              aria-label={`${exam} portal notification guideline`}
              className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/85 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p className="leading-relaxed font-medium">{portalNotice}</p>
            </div>
          )
        )}

        {/* Sub-Tabs */}
        <div
          role="tablist"
          aria-label={`${exam} document types`}
          className="mt-3.5 flex flex-wrap gap-2"
        >
          {isBpsc && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === "bpsc-kit"}
              onClick={() => setMode("bpsc-kit")}
              className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-all ${
                mode === "bpsc-kit"
                  ? "border-rose-600 bg-rose-600 text-white shadow-sm shadow-rose-500/20"
                  : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Dual Sign + 100 KB Kit</span>
            </button>
          )}

          {visiblePresets.map((preset) => {
            const meta = getTabMeta(preset.docType);
            const Icon = meta.icon;
            const active =
              mode === "preset" && currentPreset?.id === preset.id;
            const isReady = Boolean(formattedDocs[preset.id]);

            const className = `inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all ${
              active
                ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            }`;

            const content = (
              <>
                <span aria-hidden="true">{meta.emoji}</span>
                <Icon
                  className={`hidden h-3.5 w-3.5 shrink-0 sm:inline-block ${
                    active ? "text-white" : meta.accent
                  }`}
                  aria-hidden="true"
                />
                <span>{preset.docType}</span>
                <span
                  className={`rounded-lg px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? "bg-white/15 text-slate-100"
                      : "bg-white text-slate-600"
                  }`}
                >
                  {preset.widthPx}×{preset.heightPx}
                </span>
                {isReady && (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? "text-emerald-300" : "text-emerald-600"
                    }`}
                    aria-label="Formatted"
                  />
                )}
              </>
            );

            if (inPlace) {
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectPresetTab(preset)}
                  className={className}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={preset.id}
                to={`/${preset.slug}`}
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPresetTab(preset)}
                className={className}
              >
                {content}
              </Link>
            );
          })}

          <button
            type="button"
            role="tab"
            aria-selected={mode === "pdf"}
            onClick={() => setMode("pdf")}
            className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all ${
              mode === "pdf"
                ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-500/20"
                : "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <span aria-hidden="true">📄</span>
            <FileCheck2 className="hidden h-3.5 w-3.5 shrink-0 sm:inline-block" aria-hidden="true" />
            <span>{pdfConfig.tabLabel}</span>
            {formattedDocs.pdf && (
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  mode === "pdf" ? "text-emerald-200" : "text-emerald-600"
                }`}
                aria-label="Formatted"
              />
            )}
          </button>
        </div>
      </div>

      {/* Persistent One-Click Application Kit (.ZIP) Downloader */}
      <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/60 via-white to-emerald-50/60 p-4 shadow-xs sm:px-5 sm:py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <FileArchive
                className="h-4 w-4 shrink-0 text-indigo-600"
                aria-hidden="true"
              />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Download Complete {shortExamName} Application Kit (.ZIP)
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  readyCount > 0
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {readyCount} of {totalExpectedDocs} documents formatted
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {expectedItems.map((item) => (
                <span
                  key={item.key}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-medium ${
                    item.ready
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {item.ready ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Circle className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                  {item.ready && (
                    <span className="font-mono font-bold">
                      ({item.ready.sizeKB} KB)
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={readyCount === 0 || isZipping}
            onClick={handleDownloadZipPack}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all ${
              readyCount > 0 && !isZipping
                ? "cursor-pointer bg-indigo-600 text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700"
                : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
            }`}
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isZipping
                ? "Building ZIP..."
                : readyCount > 0
                  ? `Download ${zipFilename} (${readyCount})`
                  : "Format 1+ Document to Export ZIP"}
            </span>
          </button>
        </div>
      </div>

      {/* Active Sub-Tool Panel */}
      {mode === "bpsc-kit" && isBpsc ? (
        <Suspense fallback={<WorkspaceToolFallback label="Loading BPSC Kit..." />}>
          <BpscKitTab
            onOpenHindiHelper={onOpenHindiHelper}
            onProcessedOutput={handleTrackOutput}
          />
        </Suspense>
      ) : mode === "pdf" ? (
        <div className="space-y-4 rounded-3xl border border-slate-200/70 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                {exam} — {pdfConfig.tabLabel}
              </h2>
              <p className="text-xs text-slate-500">{pdfConfig.description}</p>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[11px] font-bold text-emerald-700">
              {pdfConfig.badge}
            </span>
          </div>
          <Suspense fallback={<WorkspaceToolFallback label="Loading PDF compressor..." />}>
            <CompressPdfTool
              initialPresetId={pdfConfig.pdfPresetId}
              lockedPreset={pdfConfig}
              onProcessedOutput={handleTrackOutput}
            />
          </Suspense>
        </div>
      ) : currentPreset ? (
        <PhotoSignatureResizer
          activeSpec={currentPreset}
          onOpenHindiHelper={onOpenHindiHelper}
          onProcessedOutput={handleTrackOutput}
        />
      ) : null}
    </section>
  );
}
