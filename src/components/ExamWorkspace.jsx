import { Suspense, lazy, useCallback, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import CopyButton from "./CopyButton";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Fingerprint,
  Layers,
  PenTool,
  ShieldCheck,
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
    <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-stone-200 bg-white p-6 text-xs font-medium text-stone-600">
      {label}
    </div>
  );
}

function getTabMeta(docType = "") {
  const lower = docType.toLowerCase();
  if (lower.includes("thumb") || lower.includes("finger")) {
    return {
      icon: Fingerprint,
      accent: "text-amber-600",
    };
  }
  if (lower.includes("signature")) {
    return {
      icon: PenTool,
      accent: "text-rose-600",
    };
  }
  if (lower.includes("declaration")) {
    return {
      icon: FileText,
      accent: "text-rose-600",
    };
  }
  return {
    icon: Camera,
    accent: "text-pink-600",
  };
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
  const { pathname } = useLocation();
  const safeExam = exam || "Exam";
  const presets = useMemo(() => getExamGroupPresets(safeExam) || [], [safeExam]);
  const livePhotoPreset = useMemo(
    () => presets.find((p) => p?.livePhotoOnly) || null,
    [presets]
  );
  const isLivePhotoExam = Boolean(livePhotoPreset);
  const visiblePresets = useMemo(
    () => presets.filter((p) => p && !p.livePhotoOnly),
    [presets]
  );
  const pdfConfig = useMemo(
    () => getExamPdfConfig(safeExam, category) || {},
    [safeExam, category]
  );
  const isBpsc = safeExam.startsWith("BPSC");
  const portalUrl = useMemo(
    () => getPortalUrl(safeExam, category) || "",
    [safeExam, category]
  );
  const portalNotice = useMemo(
    () =>
      presets.find((p) => !p.livePhotoOnly && p.portalNotice)?.portalNotice ||
      getPortalNotice(safeExam),
    [presets, safeExam]
  );
  const verifiedYear = presets[0]?.verifiedYear || "2026/2027";

  const contextKey = `${safeExam}|${activePresetId || ""}|${initialMode}`;
  const [modeState, setModeState] = useState({
    contextKey,
    value: initialMode,
  });
  const mode =
    modeState.contextKey === contextKey ? modeState.value : initialMode;

  const defaultPresetId = useMemo(() => {
    const valid = visiblePresets.find((p) => p.id === activePresetId);
    return valid?.id || visiblePresets[0]?.id || null;
  }, [activePresetId, visiblePresets]);

  const [localPresetState, setLocalPresetState] = useState({
    contextKey,
    value: defaultPresetId,
  });
  const localPresetId =
    localPresetState.contextKey === contextKey
      ? localPresetState.value
      : defaultPresetId;

  const [formattedDocsState, setFormattedDocsState] = useState({
    exam: safeExam,
    docs: {},
  });
  const formattedDocs =
    formattedDocsState.exam === safeExam ? formattedDocsState.docs : {};

  const currentPreset = useMemo(() => {
    const targetId = inPlace ? localPresetId : activePresetId || localPresetId;
    return (
      visiblePresets.find((p) => p.id === targetId) ||
      visiblePresets[0] ||
      null
    );
  }, [inPlace, localPresetId, activePresetId, visiblePresets]);

  const handleSelectPresetTab = (preset) => {
    if (!preset?.id) return;
    setLocalPresetState({ contextKey, value: preset.id });
    setModeState({ contextKey, value: "preset" });
  };

  const handleTrackOutput = useCallback(
    (doc) => {
      if (!doc?.key || !doc?.blob) return;
      setFormattedDocsState((prev) => ({
        exam: safeExam,
        docs: {
          ...(prev.exam === safeExam ? prev.docs : {}),
          [doc.key]: doc,
        },
      }));
    },
    [safeExam]
  );

  return (
    <section
      aria-label={`${exam} multi-document workspace`}
      className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white"
    >
      {/* Exam Document Switcher Bar */}
      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-2.5 border-b border-stone-200 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
                <Sparkles className="h-3 w-3 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
                <span>{exam} Document Suite</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" strokeWidth={1.5} aria-hidden="true" />
                <span>Verified {verifiedYear}</span>
              </span>
              {mode === "preset" && currentPreset && (
                <>
                  <span className="inline-flex items-center rounded-full border border-stone-200 bg-[#FAF8F5] px-3 py-0.5 font-mono tabular-nums text-[11px] font-semibold text-stone-700">
                    {currentPreset.widthPx} × {currentPreset.heightPx} px •{" "}
                    {currentPreset.dpi} DPI • {currentPreset.minKB}–
                    {currentPreset.maxKB} KB • JPG
                  </span>
                  <CopyButton
                    label="Copy Specs"
                    ariaLabel={`Copy ${safeExam} ${currentPreset.docType} specifications`}
                    text={`${safeExam} ${currentPreset.docType}: ${currentPreset.widthPx}x${currentPreset.heightPx} px, ${currentPreset.dpi} DPI, ${currentPreset.minKB}-${currentPreset.maxKB} KB (JPG)`}
                  />
                </>
              )}
              {mode === "pdf" && (
                <>
                  <span className="inline-flex items-center rounded-full border border-stone-200 bg-[#FAF8F5] px-3 py-0.5 font-mono tabular-nums text-[11px] font-semibold text-stone-700">
                    {pdfConfig.badge} • PDF
                  </span>
                  <CopyButton
                    label="Copy Specs"
                    ariaLabel={`Copy ${safeExam} PDF specifications`}
                    text={`${safeExam} PDF: ${pdfConfig.badge || "Under 100 KB"} (PDF)`}
                  />
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-stone-600">
              Switch between official {exam} upload requirements below — all specs pre-locked for{" "}
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-rose-700 hover:underline"
              >
                {portalUrl.replace(/^https?:\/\//, "")}
              </a>
            </p>
            <p className="mt-1 text-xs font-medium text-stone-500">
              Verified for 2026–27 Guidelines • Updated Dec 2026
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CopyButton
              label="Copy Link"
              ariaLabel={`Copy canonical link for ${safeExam}`}
              text={
                pathname && pathname !== "/"
                  ? `https://sarkariformat.com/${pathname.replace(/^\/+|\/+$/g, "")}/`
                  : currentPreset?.slug
                    ? `https://sarkariformat.com/${currentPreset.slug}/`
                    : "https://sarkariformat.com/"
              }
            />
            {showChangeExam &&
              (onChangeExam ? (
                <button
                  type="button"
                  onClick={onChangeExam}
                  className="inline-flex w-fit items-center gap-1 rounded-lg border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-rose-300 hover:text-stone-900"
                >
                  <span>← Change Exam</span>
                </button>
              ) : (
                <Link
                  to="/"
                  className="inline-flex w-fit items-center gap-1 rounded-lg border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-rose-300 hover:text-stone-900"
                >
                  <span>← Change Exam</span>
                </Link>
              ))}
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF8F5] px-3 py-1 text-[11px] font-medium text-stone-700">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
              <span>100% Client-Side</span>
            </span>
          </div>
        </div>

        {/* Live Webcam Photo Required Banner (removes uploadable Photograph section) */}
        {isLivePhotoExam ? (
          <div
            role="alert"
            aria-label={`${exam} live webcam photo requirement`}
            className="mt-3.5 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 sm:text-sm"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-bold text-amber-950">
                Live Webcam Photo Required: This portal captures your photo live during registration. Do not upload a photo file—proceed directly to your Signature or Document requirements below.
              </p>
            </div>
          </div>
        ) : (
          portalNotice && (
            <div
              role="note"
              aria-label={`${exam} portal notification guideline`}
              className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/85 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                strokeWidth={1.5}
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
              onClick={() => setModeState({ contextKey, value: "bpsc-kit" })}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                mode === "bpsc-kit"
                  ? "border-rose-200 bg-rose-100/80 text-rose-800"
                  : "border-stone-200 bg-white text-stone-700 hover:border-rose-300 hover:text-stone-900"
              }`}
            >
              <Layers className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Dual Sign + 100 KB Kit</span>
            </button>
          )}

          {visiblePresets.map((preset) => {
            const meta = getTabMeta(preset.docType);
            const Icon = meta.icon;
            const active =
              mode === "preset" && currentPreset?.id === preset.id;
            const isReady = Boolean(formattedDocs[preset.id]);

            const className = `inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              active
                ? "border-rose-200 bg-rose-100/80 text-rose-800"
                : "border-stone-200 bg-white text-stone-700 hover:border-rose-300 hover:text-stone-900"
            }`;

            const content = (
              <>
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-rose-600" : meta.accent
                  }`}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>{preset.docType}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono tabular-nums text-[10px] ${
                    active
                      ? "bg-white text-rose-700"
                      : "bg-[#FAF8F5] text-stone-600"
                  }`}
                >
                  {preset.widthPx}×{preset.heightPx}
                </span>
                {isReady && (
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-emerald-300" : "text-emerald-600"
                    }`}
                    strokeWidth={1.5}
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
                to={`/${preset.slug}/`}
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
            onClick={() => setModeState({ contextKey, value: "pdf" })}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              mode === "pdf"
                ? "border-rose-200 bg-rose-100/80 text-rose-800"
                : "border-stone-200 bg-white text-stone-700 hover:border-rose-300 hover:text-stone-900"
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{pdfConfig.tabLabel}</span>
            {formattedDocs.pdf && (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600"
                strokeWidth={1.5}
                aria-label="Formatted"
              />
            )}
          </button>
        </div>
      </div>

      {/* Active Sub-Tool Panel */}
      {mode === "bpsc-kit" && isBpsc ? (
        <div className="p-5 sm:p-6">
          <Suspense fallback={<WorkspaceToolFallback label="Loading BPSC Kit..." />}>
            <BpscKitTab
              embedded
              onOpenHindiHelper={onOpenHindiHelper}
              onProcessedOutput={handleTrackOutput}
            />
          </Suspense>
        </div>
      ) : mode === "pdf" ? (
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3.5">
            <div>
              <h2 className="font-display text-base font-bold text-stone-900 sm:text-lg">
                {exam} — {pdfConfig.tabLabel}
              </h2>
              <p className="text-xs text-stone-600">{pdfConfig.description}</p>
            </div>
            <span className="rounded-full border border-stone-200 bg-[#FAF8F5] px-3 py-1 font-mono tabular-nums text-[11px] font-semibold text-stone-700">
              {pdfConfig.badge}
            </span>
          </div>
          <Suspense fallback={<WorkspaceToolFallback label="Loading PDF compressor..." />}>
            <CompressPdfTool
              embedded
              initialPresetId={pdfConfig.pdfPresetId}
              lockedPreset={pdfConfig}
              onProcessedOutput={handleTrackOutput}
            />
          </Suspense>
        </div>
      ) : currentPreset ? (
        <PhotoSignatureResizer
          embedded
          activeSpec={currentPreset}
          onOpenHindiHelper={onOpenHindiHelper}
          onProcessedOutput={handleTrackOutput}
        />
      ) : null}
    </section>
  );
}
