import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileUp,
  GripVertical,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  exportOrganizedPdf,
  renderPdfThumbnails,
} from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import {
  ExamPresetStrip,
  PdfProgressBar,
  PdfResultBadge,
} from "./PdfUiShared";

const ORGANIZE_PRESETS = [
  {
    id: "original",
    label: "Original Quality",
    specSummary: "Lossless page reorder/extract",
    maxKB: null,
  },
  {
    id: "bpsc-100",
    label: "Max 100 KB",
    specSummary: "Compress output ≤100 KB",
    maxKB: 100,
  },
  {
    id: "upsc-300",
    label: "Max 300 KB",
    specSummary: "Compress output ≤300 KB",
    maxKB: 300,
  },
  {
    id: "custom",
    label: "Custom KB",
    specSummary: "Set custom max KB",
    maxKB: null,
  },
];

export default function OrganizePdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [presetId, setPresetId] = useState("original");
  const [customKB, setCustomKB] = useState(200);
  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState("");
  const [initialPages, setInitialPages] = useState([]);
  const [pages, setPages] = useState([]); // [{ pageNumber, index, dataUrl, checked }]
  const [dragIndex, setDragIndex] = useState(null);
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
    ORGANIZE_PRESETS.find((p) => p.id === presetId) || ORGANIZE_PRESETS[0];
  const effectiveMaxKB =
    presetId === "custom" ? Math.max(20, customKB) : activePreset.maxKB;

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
    setProgress({ stage: "thumbnails", percent: 5, message: "Rendering page thumbnails..." });

    try {
      const rendered = await renderPdfThumbnails(file, { onProgress: setProgress });
      const list = rendered.thumbnails.map((t) => ({ ...t, checked: false }));
      setPdfBytes(rendered.bytes);
      setFileName(file.name);
      setInitialPages(list);
      setPages(list);
    } catch (err) {
      setError(err?.message || "Failed to load PDF pages.");
    } finally {
      setIsBusy(false);
    }
  };

  const movePage = (idx, delta) => {
    setPages((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setResult(null);
  };

  const deletePage = (idx) => {
    setPages((prev) => prev.filter((_, i) => i !== idx));
    setResult(null);
  };

  const toggleCheck = (idx) => {
    setPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, checked: !p.checked } : p))
    );
  };

  const handleExport = async (onlyChecked = false) => {
    if (!pdfBytes) return;
    const chosen = onlyChecked ? pages.filter((p) => p.checked) : pages;
    if (chosen.length === 0) {
      setError(
        onlyChecked
          ? "Check at least 1 page to extract."
          : "Keep at least 1 page to export."
      );
      return;
    }

    setError(null);
    setIsBusy(true);
    setProgress({ stage: "organizing", percent: 15, message: "Building new PDF..." });

    try {
      const res = await exportOrganizedPdf(pdfBytes, {
        pageIndices: chosen.map((p) => p.index),
        maxKB: effectiveMaxKB,
        onProgress: setProgress,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult({ ...res, modeLabel: onlyChecked ? "Extracted" : "Organized" });
    } catch (err) {
      setError(err?.message || "Failed to export PDF.");
    } finally {
      setIsBusy(false);
    }
  };

  const checkedCount = pages.filter((p) => p.checked).length;

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={ORGANIZE_PRESETS}
        selectedId={presetId}
        onSelect={(p) => setPresetId(p.id)}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
      />

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to organize or delete pages"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-7 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          {fileName ? `${fileName} (${pages.length} active pages)` : "Upload PDF to reorder, delete, or extract pages"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Remove blank pages, reorder marksheets, or extract specific pages with checkboxes
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-4 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-50"
        >
          {pdfBytes ? "Choose Another PDF" : "Upload PDF File"}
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <span className="text-xs font-bold text-slate-700">
              Drag cards or use arrows to reorder • {checkedCount} checked for extract
            </span>
            <button
              type="button"
              onClick={() => {
                setPages(initialPages);
                setResult(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Pages</span>
            </button>
          </div>

          {pages.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              All pages deleted. Click &ldquo;Reset Pages&rdquo; to restore.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {pages.map((page, idx) => (
                <div
                  key={`${page.pageNumber}-${idx}`}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      const copy = [...pages];
                      const [moved] = copy.splice(dragIndex, 1);
                      copy.splice(idx, 0, moved);
                      setPages(copy);
                      setResult(null);
                    }
                    setDragIndex(null);
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-2.5 transition-colors ${
                    page.checked
                      ? "border-indigo-500 bg-indigo-50/70"
                      : "border-indigo-100 bg-indigo-50/30"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-1">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={page.checked}
                        onChange={() => toggleCheck(idx)}
                        aria-label={`Select page ${page.pageNumber} for extract`}
                        className="h-3.5 w-3.5 rounded border-indigo-300 text-indigo-600"
                      />
                      <span>Page {page.pageNumber}</span>
                    </label>
                    <GripVertical
                      className="hidden h-4 w-4 text-slate-400 sm:block"
                      aria-hidden="true"
                    />
                  </div>

                  <img
                    src={page.dataUrl}
                    alt={`Page ${page.pageNumber}`}
                    className="h-32 w-full rounded border border-slate-200 bg-white object-contain"
                  />

                  <div className="mt-2 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move page ${page.pageNumber} left`}
                        disabled={idx === 0}
                        onClick={() => movePage(idx, -1)}
                        className="rounded border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100 disabled:opacity-35"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move page ${page.pageNumber} right`}
                        disabled={idx === pages.length - 1}
                        onClick={() => movePage(idx, 1)}
                        className="rounded border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100 disabled:opacity-35"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-label={`Delete page ${page.pageNumber}`}
                      onClick={() => deletePage(idx)}
                      className="rounded border border-[#DC2626]/35 bg-white p-1 text-[#DC2626] hover:bg-[#FEE2E2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Export Actions */}
          <div className="flex flex-wrap gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={pages.length === 0}
              onClick={() => handleExport(false)}
              className="flex-1 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50 sm:flex-none"
            >
              Export Organized PDF ({pages.length} pages)
            </button>
            <button
              type="button"
              disabled={checkedCount === 0}
              onClick={() => handleExport(true)}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-slate-900 disabled:opacity-45 sm:flex-none"
            >
              Extract Checked Only ({checkedCount})
            </button>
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
                  ? `${result.modeLabel} • Max ${effectiveMaxKB} KB`
                  : `${result.modeLabel} • ${result.pageCount} pages`
              }
            />
            <p className="font-mono tabular-nums text-xs text-slate-600">
              Exported {result.pageCount} page{result.pageCount > 1 ? "s" : ""} •{" "}
              <strong className="text-indigo-700">{result.sizeKB} KB</strong>
            </p>
          </div>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}-organized.pdf`}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
