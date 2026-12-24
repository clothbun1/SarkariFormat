import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crop,
  Download,
  FileUp,
  RotateCcw,
} from "lucide-react";
import {
  cropPdfDocument,
  renderPdfThumbnails,
  renderSinglePdfPagePreview,
} from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import {
  ExamPresetStrip,
  PdfProgressBar,
  PdfResultBadge,
} from "./PdfUiShared";

const CROP_PRESETS = [
  {
    id: "original",
    label: "Original (Lossless Crop)",
    specSummary: "Updates PDF CropBox cleanly",
    maxKB: null,
  },
  {
    id: "bpsc-100",
    label: "Auto-Compress 100 KB",
    specSummary: "Crop + Compress ≤100 KB",
    maxKB: 100,
  },
  {
    id: "upsc-300",
    label: "Auto-Compress 300 KB",
    specSummary: "Crop + Compress ≤300 KB",
    maxKB: 300,
  },
  {
    id: "custom",
    label: "Custom KB",
    specSummary: "Crop + custom max KB",
    maxKB: null,
  },
];

const DEFAULT_CROP = { left: 0.05, top: 0.05, right: 0.95, bottom: 0.95 };

export default function CropPdfTool() {
  const inputRef = useRef(null);
  const stageRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [presetId, setPresetId] = useState("original");
  const [customKB, setCustomKB] = useState(150);
  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [previewCache, setPreviewCache] = useState({}); // { [pageNum]: { dataUrl, width, height } }
  const [applyToAll, setApplyToAll] = useState(true);
  const [cropByPage, setCropByPage] = useState({}); // { [idx]: { left, top, right, bottom } }
  const [dragState, setDragState] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  const activePreset =
    CROP_PRESETS.find((p) => p.id === presetId) || CROP_PRESETS[0];
  const effectiveMaxKB =
    presetId === "custom" ? Math.max(20, customKB) : activePreset.maxKB;

  const activeCrop = cropByPage[currentPageIdx] || DEFAULT_CROP;

  const setActiveCrop = (updater) => {
    setCropByPage((prev) => {
      const curr = prev[currentPageIdx] || DEFAULT_CROP;
      const next = typeof updater === "function" ? updater(curr) : updater;
      if (applyToAll) {
        const allMap = {};
        for (let i = 0; i < numPages; i += 1) allMap[i] = next;
        return allMap;
      }
      return { ...prev, [currentPageIdx]: next };
    });
    setResult(null);
  };

  // Load high-res preview for active page
  useEffect(() => {
    if (!pdfBytes) return;
    const pageNum = currentPageIdx + 1;
    if (previewCache[pageNum]) return;

    let cancelled = false;
    (async () => {
      try {
        const preview = await renderSinglePdfPagePreview(pdfBytes, pageNum);
        if (!cancelled) {
          setPreviewCache((prev) => ({ ...prev, [pageNum]: preview }));
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || "Failed to render preview.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pdfBytes, currentPageIdx, previewCache]);

  // Pointer drag/resize handlers for interactive crop overlay
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dx = (e.clientX - dragState.startX) / rect.width;
      const dy = (e.clientY - dragState.startY) / rect.height;
      const s = dragState.startCrop;
      const minSpan = 0.1;

      let next = { ...s };
      if (dragState.mode === "move") {
        const w = s.right - s.left;
        const h = s.bottom - s.top;
        let nl = Math.max(0, Math.min(1 - w, s.left + dx));
        let nt = Math.max(0, Math.min(1 - h, s.top + dy));
        next = { left: nl, top: nt, right: nl + w, bottom: nt + h };
      } else {
        if (dragState.mode.includes("w")) {
          next.left = Math.max(0, Math.min(s.right - minSpan, s.left + dx));
        }
        if (dragState.mode.includes("e")) {
          next.right = Math.min(1, Math.max(s.left + minSpan, s.right + dx));
        }
        if (dragState.mode.includes("n")) {
          next.top = Math.max(0, Math.min(s.bottom - minSpan, s.top + dy));
        }
        if (dragState.mode.includes("s")) {
          next.bottom = Math.min(1, Math.max(s.top + minSpan, s.bottom + dy));
        }
      }

      setActiveCrop(next);
    };

    const handleUp = () => setDragState(null);

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [dragState, applyToAll, numPages, currentPageIdx]);

  const handleFilePick = async (file) => {
    if (!file) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setError(null);
    setResult(null);
    setIsBusy(true);
    setProgress({ stage: "loading", percent: 25, message: "Reading PDF pages..." });

    try {
      const rendered = await renderPdfThumbnails(file, {
        maxSidePx: 200,
        onProgress: setProgress,
      });
      setPdfBytes(rendered.bytes);
      setFileName(file.name);
      setNumPages(rendered.numPages);
      setCurrentPageIdx(0);
      setPreviewCache({});
      setCropByPage({ 0: DEFAULT_CROP });
    } catch (err) {
      setError(err?.message || "Could not open PDF.");
    } finally {
      setIsBusy(false);
    }
  };

  const startDrag = (e, mode) => {
    e.preventDefault();
    e.stopPropagation();
    setDragState({
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...activeCrop },
    });
  };

  const handleApplyCrop = async () => {
    if (!pdfBytes) return;
    setError(null);
    setIsBusy(true);
    setProgress({ stage: "cropping", percent: 15, message: "Cropping PDF locally..." });

    try {
      const res = await cropPdfDocument(pdfBytes, {
        cropByPage,
        applyToAll,
        activeCrop,
        maxKB: effectiveMaxKB,
        onProgress: setProgress,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to crop PDF.");
    } finally {
      setIsBusy(false);
    }
  };

  const activePreview = previewCache[currentPageIdx + 1];

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={CROP_PRESETS}
        selectedId={presetId}
        onSelect={(p) => setPresetId(p.id)}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
      />

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to crop"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-6 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30">
        <p className="text-sm font-bold text-slate-900">
          {fileName
            ? `${fileName} (${numPages} pages)`
            : "Upload PDF scan to trim dark edges, fingers, or extra margins"}
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-50"
        >
          <FileUp className="h-4 w-4" aria-hidden="true" />
          <span>{pdfBytes ? "Choose Another PDF" : "Upload PDF File"}</span>
        </button>
      </div>

      {isBusy && <PdfProgressBar progress={progress} />}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {pdfBytes && !isBusy && (
        <div className="space-y-4 border-t border-slate-200 pt-4">
          {/* Controls Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPageIdx === 0}
                onClick={() => setCurrentPageIdx((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-slate-300 bg-slate-50 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-bold text-slate-800">
                Page {currentPageIdx + 1} of {numPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={currentPageIdx >= numPages - 1}
                onClick={() =>
                  setCurrentPageIdx((i) => Math.min(numPages - 1, i + 1))
                }
                className="rounded-lg border border-slate-300 bg-slate-50 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                role="group"
                aria-label="Crop scope"
              >
                <button
                  type="button"
                  onClick={() => setApplyToAll(false)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    !applyToAll
                      ? "bg-[#D97706] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Current Page Only
                </button>
                <button
                  type="button"
                  onClick={() => setApplyToAll(true)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    applyToAll
                      ? "bg-[#D97706] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Same Crop to All Pages
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveCrop(DEFAULT_CROP)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Box</span>
              </button>
            </div>
          </div>

          {/* Interactive Page Preview + Crop Overlay */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="flex justify-center rounded-xl border border-slate-200 bg-slate-900 p-3 lg:col-span-8">
              {activePreview ? (
                <div
                  ref={stageRef}
                  className="relative inline-block max-h-[420px] select-none touch-none"
                >
                  <img
                    src={activePreview.dataUrl}
                    alt={`Crop preview page ${currentPageIdx + 1}`}
                    className="block max-h-[420px] w-auto rounded-xs"
                    draggable={false}
                  />

                  {/* Dimmed Outside Overlay */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-slate-950/50"
                    style={{
                      clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% ${activeCrop.top * 100}%, ${activeCrop.left * 100}% ${activeCrop.top * 100}%, ${activeCrop.left * 100}% ${activeCrop.bottom * 100}%, ${activeCrop.right * 100}% ${activeCrop.bottom * 100}%, ${activeCrop.right * 100}% ${activeCrop.top * 100}%, 0% ${activeCrop.top * 100}%)`,
                    }}
                  />

                  {/* Active Draggable Crop Box */}
                  <div
                    onPointerDown={(e) => startDrag(e, "move")}
                    style={{
                      left: `${activeCrop.left * 100}%`,
                      top: `${activeCrop.top * 100}%`,
                      width: `${(activeCrop.right - activeCrop.left) * 100}%`,
                      height: `${(activeCrop.bottom - activeCrop.top) * 100}%`,
                    }}
                    className="absolute cursor-move border-2 border-indigo-400 shadow-[0_0_0_1px_rgba(15,23,42,0.5)]"
                  >
                    {/* 4 Corner Handles */}
                    <button
                      type="button"
                      aria-label="Resize top-left crop corner"
                      onPointerDown={(e) => startDrag(e, "nw")}
                      className="absolute -top-2 -left-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-indigo-600"
                    />
                    <button
                      type="button"
                      aria-label="Resize top-right crop corner"
                      onPointerDown={(e) => startDrag(e, "ne")}
                      className="absolute -top-2 -right-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-white bg-indigo-600"
                    />
                    <button
                      type="button"
                      aria-label="Resize bottom-left crop corner"
                      onPointerDown={(e) => startDrag(e, "sw")}
                      className="absolute -bottom-2 -left-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-white bg-indigo-600"
                    />
                    <button
                      type="button"
                      aria-label="Resize bottom-right crop corner"
                      onPointerDown={(e) => startDrag(e, "se")}
                      className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-indigo-600"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex h-64 items-center text-xs text-slate-300">
                  Rendering page preview...
                </div>
              )}
            </div>

            {/* Edge Trim Sliders + Apply Button */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-4">
              <div className="space-y-3">
                <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Fine Edge Trim
                </p>

                {[
                  {
                    label: "Left Trim",
                    val: Math.round(activeCrop.left * 100),
                    onChange: (pct) =>
                      setActiveCrop((c) => ({
                        ...c,
                        left: Math.min(c.right - 0.1, pct / 100),
                      })),
                  },
                  {
                    label: "Top Trim",
                    val: Math.round(activeCrop.top * 100),
                    onChange: (pct) =>
                      setActiveCrop((c) => ({
                        ...c,
                        top: Math.min(c.bottom - 0.1, pct / 100),
                      })),
                  },
                  {
                    label: "Right Trim",
                    val: Math.round((1 - activeCrop.right) * 100),
                    onChange: (pct) =>
                      setActiveCrop((c) => ({
                        ...c,
                        right: Math.max(c.left + 0.1, 1 - pct / 100),
                      })),
                  },
                  {
                    label: "Bottom Trim",
                    val: Math.round((1 - activeCrop.bottom) * 100),
                    onChange: (pct) =>
                      setActiveCrop((c) => ({
                        ...c,
                        bottom: Math.max(c.top + 0.1, 1 - pct / 100),
                      })),
                  },
                ].map((ctrl) => (
                  <div key={ctrl.label}>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                      <span>{ctrl.label}</span>
                      <span className="font-mono">{ctrl.val}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={45}
                      value={ctrl.val}
                      onChange={(e) => ctrl.onChange(Number(e.target.value))}
                      className="mt-1 h-1.5 w-full cursor-pointer accent-indigo-600"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleApplyCrop}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309]"
              >
                <Crop className="h-4 w-4" aria-hidden="true" />
                <span>
                  Apply Crop
                  {effectiveMaxKB ? ` & Compress ≤${effectiveMaxKB} KB` : ""}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {result && !isBusy && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <PdfResultBadge
              hitTarget={result.hitTarget}
              sizeKB={result.sizeKB}
              limitText={
                effectiveMaxKB
                  ? `Cropped • Max ${effectiveMaxKB} KB`
                  : `Cropped • ${result.pageCount} pages`
              }
            />
            <p className="font-mono tabular-nums text-xs text-slate-600">
              Pages: <strong>{result.pageCount}</strong> • Output Size:{" "}
              <strong className="text-indigo-700">{result.sizeKB} KB</strong>
            </p>
          </div>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}-cropped.pdf`}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Cropped PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
