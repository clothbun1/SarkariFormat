import { useEffect, useRef, useState } from "react";
import { Download, FileUp, RotateCcw, Trash2 } from "lucide-react";
import { exportOrganizedPdf, renderPdfThumbnails } from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function DeletePagesPdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState("");
  const [pages, setPages] = useState([]);
  const [deletedIndices, setDeletedIndices] = useState(new Set());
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
    setDeletedIndices(new Set());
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

  const toggleDelete = (pageIdx) => {
    setResult(null);
    setDeletedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(pageIdx)) next.delete(pageIdx);
      else next.add(pageIdx);
      return next;
    });
  };

  const handleExport = async () => {
    if (!pdfBytes) return;
    const keepIndices = pages
      .filter((p) => !deletedIndices.has(p.index))
      .map((p) => p.index);
    if (keepIndices.length === 0) {
      setError("You must keep at least 1 page in the PDF.");
      return;
    }

    setError(null);
    setIsBusy(true);
    setProgress({ stage: "saving", percent: 45, message: "Removing selected pages..." });
    try {
      const res = await exportOrganizedPdf(pdfBytes, {
        pageIndices: keepIndices,
        maxKB: null,
        onProgress: setProgress,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Could not delete pages.");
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
        aria-label="Upload PDF to delete pages"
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
          {fileName ? `${fileName} (${pages.length} pages)` : "Upload PDF to delete unwanted pages"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Click any page thumbnail below to mark it for removal, then export the clean PDF.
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              {deletedIndices.size} marked for deletion • {pages.length - deletedIndices.size} keeping
            </span>
            <div className="flex gap-2">
              {deletedIndices.size > 0 && (
                <button
                  type="button"
                  onClick={() => setDeletedIndices(new Set())}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                disabled={isBusy || deletedIndices.size === 0}
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Selected Pages &amp; Save</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {pages.map((p) => {
              const marked = deletedIndices.has(p.index);
              return (
                <button
                  key={p.index}
                  type="button"
                  onClick={() => toggleDelete(p.index)}
                  className={`relative overflow-hidden rounded-lg border p-2 text-left transition-all ${
                    marked
                      ? "border-[#DC2626] bg-[#FEE2E2] opacity-70"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <img
                    src={p.dataUrl}
                    alt={`Page ${p.pageNumber}`}
                    className="aspect-3/4 w-full rounded object-contain bg-slate-50"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-700">Page {p.pageNumber}</span>
                    {marked && (
                      <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] text-white">
                        Delete
                      </span>
                    )}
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
            Updated PDF Ready ({result.sizeKB} KB • {result.pageCount} pages kept)
          </p>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}-trimmed.pdf`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
