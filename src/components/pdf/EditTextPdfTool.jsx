import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  Plus,
  Trash2,
  Type,
} from "lucide-react";
import { renderSinglePdfPagePreview } from "../../utils/pdfTools";
import { editTextInPdfDocument } from "../../utils/pdfAdvancedTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function EditTextPdfTool() {
  const inputRef = useRef(null);
  const stageRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [previewUrl, setPreviewUrl] = useState("");

  const [textValue, setTextValue] = useState("Approved / Verified");
  const [fontSize, setFontSize] = useState(16);
  const [colorHex, setColorHex] = useState("#0F172A");
  const [bold, setBold] = useState(false);
  const [whiteout, setWhiteout] = useState(false);
  const [xRatio, setXRatio] = useState(0.12);
  const [yRatio, setYRatio] = useState(0.18);
  const [annotations, setAnnotations] = useState([]);

  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  const loadPagePreview = async (bytes, pageNum) => {
    const preview = await renderSinglePdfPagePreview(bytes, pageNum);
    setNumPages(preview.numPages);
    setPreviewUrl(preview.dataUrl);
  };

  const handleFilePick = async (file) => {
    if (!file) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setError(null);
    setResult(null);
    setAnnotations([]);
    setIsBusy(true);
    setProgress({ stage: "loading", percent: 25, message: "Loading PDF preview..." });

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setPdfBytes(bytes);
      setFileName(file.name);
      setActivePage(1);
      await loadPagePreview(bytes, 1);
    } catch (err) {
      setError(err?.message || "Failed to load PDF.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  const changePage = async (nextPage) => {
    if (!pdfBytes || nextPage < 1 || nextPage > numPages) return;
    setActivePage(nextPage);
    await loadPagePreview(pdfBytes, nextPage);
  };

  const handleStageClick = (e) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const rx = Math.max(0.02, Math.min(0.92, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0.02, Math.min(0.94, (e.clientY - rect.top) / rect.height));
    setXRatio(Number(rx.toFixed(3)));
    setYRatio(Number(ry.toFixed(3)));
  };

  const addAnnotation = () => {
    if (!textValue.trim() && !whiteout) {
      setError("Enter text to place or enable Whiteout Cover Box.");
      return;
    }
    setError(null);
    setResult(null);
    setAnnotations((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageIndex: activePage - 1,
        text: textValue,
        fontSize,
        colorHex,
        bold,
        whiteout,
        xRatio,
        yRatio,
        whiteoutWidthRatio: 0.3,
        whiteoutHeightRatio: 0.045,
      },
    ]);
  };

  const handleApply = async () => {
    if (!pdfBytes) return;
    const finalEdits =
      annotations.length > 0
        ? annotations
        : [
            {
              pageIndex: activePage - 1,
              text: textValue,
              fontSize,
              colorHex,
              bold,
              whiteout,
              xRatio,
              yRatio,
              whiteoutWidthRatio: 0.3,
              whiteoutHeightRatio: 0.045,
            },
          ];

    setError(null);
    setIsBusy(true);
    setProgress({ stage: "saving", percent: 40, message: "Applying text edits locally..." });

    try {
      const res = await editTextInPdfDocument(pdfBytes, finalEdits);
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Could not edit PDF text.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  const activePageAnnotations = annotations.filter(
    (a) => a.pageIndex === activePage - 1
  );

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to edit text"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-6 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2 text-sm font-bold text-slate-900">
          {fileName ? `${fileName} (${numPages} pages)` : "Upload a PDF to add or replace text"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Click anywhere on the page preview to position text or cover existing text with a whiteout box.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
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

      {previewUrl && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Click preview to set placement ({Math.round(xRatio * 100)}%, {Math.round(yRatio * 100)}%)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activePage <= 1}
                  onClick={() => changePage(activePage - 1)}
                  className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-indigo-300 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono text-xs font-semibold text-slate-700">
                  Page {activePage} / {numPages}
                </span>
                <button
                  type="button"
                  disabled={activePage >= numPages}
                  onClick={() => changePage(activePage + 1)}
                  className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-indigo-300 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              ref={stageRef}
              onClick={handleStageClick}
              className="relative cursor-crosshair overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs"
            >
              <img src={previewUrl} alt={`PDF page ${activePage}`} className="block w-full select-none" />
              {activePageAnnotations.map((a) => (
                <div
                  key={a.id}
                  style={{
                    left: `${a.xRatio * 100}%`,
                    top: `${a.yRatio * 100}%`,
                    color: a.colorHex,
                    fontSize: `${Math.max(10, a.fontSize * 0.75)}px`,
                    fontWeight: a.bold ? 700 : 400,
                  }}
                  className={`pointer-events-none absolute rounded px-1 ${
                    a.whiteout ? "border border-slate-200 bg-white" : "bg-indigo-50/70"
                  }`}
                >
                  {a.text}
                </div>
              ))}
              <div
                style={{ left: `${xRatio * 100}%`, top: `${yRatio * 100}%` }}
                className="pointer-events-none absolute -translate-x-1 -translate-y-1 rounded border border-indigo-500 bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800"
              >
                + Cursor
              </div>
            </div>
          </div>

          <div className="space-y-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 lg:col-span-5">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Type className="h-4 w-4 text-indigo-600" strokeWidth={1.5} />
              <span>Text Overlay Controls</span>
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Text to Insert</label>
              <input
                type="text"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Type text to add or replace..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Font Size (pt)</label>
                <input
                  type="number"
                  min="8"
                  max="64"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value) || 14)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Text Color</label>
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={bold}
                  onChange={(e) => setBold(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Bold Text</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={whiteout}
                  onChange={(e) => setWhiteout(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Whiteout Background Box</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={addAnnotation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Text Item</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleApply}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
              >
                <span>Apply &amp; Save PDF</span>
              </button>
            </div>

            {annotations.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200 pt-3">
                <p className="text-[11px] font-bold text-slate-600 uppercase">
                  Queued Edits ({annotations.length})
                </p>
                <ul className="max-h-40 space-y-1.5 overflow-y-auto">
                  {annotations.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800">
                        P{item.pageIndex + 1}: {item.text || "(Whiteout box)"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAnnotations((prev) => prev.filter((x) => x.id !== item.id))
                        }
                        aria-label="Remove edit"
                        className="text-slate-400 hover:text-indigo-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {result && !isBusy && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A34A]/35 bg-[#DCFCE7] p-4">
          <div className="text-xs text-slate-800">
            <p className="font-bold text-emerald-900">
              Edited PDF Ready ({result.sizeKB} KB • {result.pageCount} pages)
            </p>
          </div>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}-edited.pdf`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Edited PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
