import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Camera,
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

export default function ExamWorkspace({
  exam,
  category = "",
  activePresetId = null,
  initialMode = "preset", // "preset" | "pdf" | "bpsc-kit"
  inPlace = false,
  onOpenHindiHelper,
}) {
  const presets = useMemo(() => getExamGroupPresets(exam), [exam]);
  const pdfConfig = useMemo(
    () => getExamPdfConfig(exam, category),
    [exam, category]
  );
  const isBpsc = exam.startsWith("BPSC");
  const portalUrl = useMemo(
    () => getPortalUrl(exam, category),
    [exam, category]
  );

  const [mode, setMode] = useState(initialMode);
  const [localPresetId, setLocalPresetId] = useState(
    activePresetId || presets[0]?.id || null
  );

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, exam, activePresetId]);

  useEffect(() => {
    if (activePresetId) {
      setLocalPresetId(activePresetId);
    } else if (presets[0]?.id) {
      setLocalPresetId(presets[0].id);
    }
  }, [activePresetId, presets]);

  const currentPreset = useMemo(() => {
    const targetId = inPlace ? localPresetId : activePresetId || localPresetId;
    return (
      presets.find((p) => p.id === targetId) || presets[0] || null
    );
  }, [inPlace, localPresetId, activePresetId, presets]);

  const handleSelectPresetTab = (preset) => {
    setLocalPresetId(preset.id);
    setMode("preset");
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
              {mode === "preset" && currentPreset && (
                <span className="font-mono text-[11px] font-semibold text-slate-600">
                  {currentPreset.widthPx}×{currentPreset.heightPx} px •{" "}
                  {currentPreset.dpi} DPI • {currentPreset.minKB}–
                  {currentPreset.maxKB} KB
                </span>
              )}
              {mode === "pdf" && (
                <span className="font-mono text-[11px] font-semibold text-emerald-700">
                  {pdfConfig.badge}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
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

          <span className="inline-flex w-fit items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>100% Client-Side</span>
          </span>
        </div>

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

          {presets.map((preset) => {
            const meta = getTabMeta(preset.docType);
            const Icon = meta.icon;
            const active =
              mode === "preset" && currentPreset?.id === preset.id;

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
                      : "bg-white text-slate-500"
                  }`}
                >
                  {preset.widthPx}×{preset.heightPx}
                </span>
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
          </button>
        </div>
      </div>

      {/* Active Sub-Tool Panel */}
      {mode === "bpsc-kit" && isBpsc ? (
        <Suspense fallback={<WorkspaceToolFallback label="Loading BPSC Kit..." />}>
          <BpscKitTab onOpenHindiHelper={onOpenHindiHelper} />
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
            <CompressPdfTool initialPresetId={pdfConfig.pdfPresetId} />
          </Suspense>
        </div>
      ) : currentPreset ? (
        <PhotoSignatureResizer
          activeSpec={currentPreset}
          onOpenHindiHelper={onOpenHindiHelper}
        />
      ) : null}
    </section>
  );
}
