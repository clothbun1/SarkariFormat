import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileOutput, FileUp } from "lucide-react";
import {
  exportOrganizedPdf,
  parseSplitRanges,
  renderPdfThumbnails,
} from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function ExtractPagesPdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState("");
  const [pages, setPages] = useState([]);
  const [selectedIndices, setSelectedIndices] = useState(new Set());
  const [rangeText, setRangeText] = useState("");

  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  const handleFilePick = async (file) => {
    if (!file) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setError(null);
    setResult(null);
    setSelectedIndices(new Set());
    setRangeText("");
    setIsBusy(true);
    setProgress({ stage: "thumbnails", percent: 10, message: "Rendering page previews..." });

    try {
      const rendered = await renderPdfThumbnails(file, { onProgress: setProgress });
      setPdfBytes(rendered.bytes);
      setFileName(file.name);
      setPages(rendered.thumbnails);
    } catch (err) {
      setError(err?.message || "Failed to load PDF pages.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  const toggleSelect = (pageIdx) => {
    setResult(null);
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(pageIdx)) next.delete(pageIdx);
      else next.add(pageIdx);
      return next;
    });
  };

  const applyRangeText = () => {
    if (!pages.length || !rangeText.trim()) return;
    try {
      const parsed = parseSplitRanges(rangeText, pages.length);
      const next = new Set(parsed.flat());
      setSelectedIndices(next);
      setError(null);
    } catch (err) {
      setError(err?.message || "Invalid page range. Try e.g. 1, 3-5");
    }
  };

  const handleExtract = async () => {
    if (!pdfBytes) return;
    const chosen = pages
      .filter((p) => selectedIndices.has(p.index))
      .map((p) => p.index);

    if (chosen.length === 0) {
      setError("Select at least 1 page to extract.");
      return;
    }

    setError(null);
    setIsBusy(true);
    setProgress({ stage: "extracting", percent: 45, message: "Extracting selected pages..." });
    try {
      const res = await exportOrganizedPdf(pdfBytes, {
        pageIndices: chosen,
        maxKB: null,
        onProgress: setProgress,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Could not extract pages.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to extract pages"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-6 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" />
        </div>
        <p className="mt-2 text-sm font-bold text-slate-900">
          {fileName ? `${fileName} (${pages.length} pages)` : "Upload PDF to extract specific pages"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Click thumbnails or enter page numbers (e.g., 1, 3-5) to save them as a separate PDF.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
        >
          {fileName ? "Choose Another PDF" : "Select PDF"}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {pages.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                placeholder="e.g., 1, 3-5"
                className="w-40 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
              <button
                type="button"
                onClick={applyRangeText}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300"
              >
                Select Range
              </button>
            </div>

            <button
              type="button"
              disabled={isBusy || selectedIndices.size === 0}
              onClick={handleExtract}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
            >
              <FileOutput className="h-3.5 w-3.5" />
              <span>Extract {selectedIndices.size} Page(s)</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {pages.map((p) => {
              const active = selectedIndices.has(p.index);
              return (
                <button
                  key={p.index}
                  type="button"
                  onClick={() => toggleSelect(p.index)}
                  className={`relative overflow-hidden rounded-lg border p-2 text-left transition-all ${
                    active
                      ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <img
                    src={p.dataUrl}
                    alt={`Page ${p.pageNumber}`}
                    className="aspect-3/4 w-full rounded bg-slate-50 object-contain"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-700">Page {p.pageNumber}</span>
                    {active && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {result && !isBusy && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A34A]/35 bg-[#DCFCE7] p-4">
          <p className="text-xs font-bold text-emerald-900">
            Extracted PDF Ready ({result.sizeKB} KB • {result.pageCount} pages)
          </p>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}-extracted.pdf`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Extracted PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
