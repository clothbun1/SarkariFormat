import { useEffect, useRef, useState } from "react";
import {
  Download,
  FileUp,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import {
  renderPdfThumbnails,
  rotatePdfDocument,
} from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar, PdfResultBadge } from "./PdfUiShared";

export default function RotatePdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState("");
  const [thumbnails, setThumbnails] = useState([]);
  const [rotations, setRotations] = useState([]); // delta degrees per page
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
    setIsBusy(true);
    setProgress({ stage: "thumbnails", percent: 5, message: "Loading PDF pages..." });

    try {
      const rendered = await renderPdfThumbnails(file, { onProgress: setProgress });
      setPdfBytes(rendered.bytes);
      setFileName(file.name);
      setThumbnails(rendered.thumbnails);
      setRotations(new Array(rendered.numPages).fill(0));
    } catch (err) {
      setError(err?.message || "Failed to load PDF pages.");
    } finally {
      setIsBusy(false);
    }
  };

  const rotatePage = (idx, delta) => {
    setRotations((prev) =>
      prev.map((deg, i) => (i === idx ? (deg + delta + 360) % 360 : deg))
    );
    setResult(null);
  };

  const rotateAllCW = () => {
    setRotations((prev) => prev.map((deg) => (deg + 90) % 360));
    setResult(null);
  };

  const resetAll = () => {
    setRotations(new Array(thumbnails.length).fill(0));
    setResult(null);
  };

  const handleSaveRotated = async () => {
    if (!pdfBytes) return;
    setError(null);
    setIsBusy(true);
    setProgress({ stage: "rotating", percent: 30, message: "Saving rotated PDF..." });

    try {
      const res = await rotatePdfDocument(pdfBytes, {
        deltaRotations: rotations,
        onProgress: setProgress,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to rotate PDF.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-600">
        <strong className="text-slate-900">Lossless Rotation:</strong> Uses{" "}
        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-800">
          pdf-lib
        </code>{" "}
        page orientation metadata so your original file quality and KB size are preserved.
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to rotate"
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
          {fileName ? `${fileName} (${thumbnails.length} pages)` : "Upload upside-down or sideways PDF scans"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Fix sideways mobile scans individually or rotate all pages at once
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

      {thumbnails.length > 0 && !isBusy && (
        <div className="space-y-4 border-t border-slate-200 pt-4">
          {/* Top Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-slate-700">
              Page Orientation Controls
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={rotateAllCW}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-slate-900"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotate All 90° CW</span>
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {thumbnails.map((thumb, idx) => {
              const deg = rotations[idx] || 0;
              return (
                <div
                  key={thumb.pageNumber}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      Page {thumb.pageNumber}
                    </span>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      {deg}°
                    </span>
                  </div>

                  <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded border border-slate-200 bg-white p-2">
                    <img
                      src={thumb.dataUrl}
                      alt={`Page ${thumb.pageNumber}`}
                      style={{ transform: `rotate(${deg}deg)` }}
                      className="max-h-24 max-w-24 object-contain transition-transform duration-150"
                    />
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      aria-label={`Rotate page ${thumb.pageNumber} 90° left`}
                      onClick={() => rotatePage(idx, -90)}
                      className="inline-flex items-center justify-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>90° L</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Rotate page ${thumb.pageNumber} 90° right`}
                      onClick={() => rotatePage(idx, 90)}
                      className="inline-flex items-center justify-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCw className="h-3 w-3" aria-hidden="true" />
                      <span>90° R</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSaveRotated}
            className="w-full rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309] sm:w-auto"
          >
            Save Rotated PDF Losslessly
          </button>
        </div>
      )}

      {result && !isBusy && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <PdfResultBadge
              hitTarget
              sizeKB={result.sizeKB}
              limitText="Lossless Rotation Applied"
            />
            <p className="font-mono tabular-nums text-xs text-slate-600">
              {result.pageCount} page{result.pageCount > 1 ? "s" : ""} •{" "}
              <strong className="text-indigo-700">{result.sizeKB} KB</strong>
            </p>
          </div>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}-rotated.pdf`}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Rotated PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
