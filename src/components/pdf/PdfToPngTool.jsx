import { useEffect, useRef, useState } from "react";
import { Archive, CheckCircle2, Download, FileImage, FileUp } from "lucide-react";
import { convertPdfToPngs } from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { ExamPresetStrip, PdfProgressBar } from "./PdfUiShared";

const PNG_DPI_PRESETS = [
  {
    id: "dpi-150",
    label: "150 DPI (Standard)",
    specSummary: "Balanced size • Lossless PNG",
    dpi: 150,
  },
  {
    id: "dpi-200",
    label: "200 DPI (Sharp)",
    specSummary: "Sharp document text • Lossless PNG",
    dpi: 200,
  },
  {
    id: "dpi-300",
    label: "300 DPI (High-Res Print)",
    specSummary: "Ultra-sharp admit cards/certs",
    dpi: 300,
  },
];

export default function PdfToPngTool() {
  const inputRef = useRef(null);
  const cleanupUrlsRef = useRef([]);

  const [presetId, setPresetId] = useState("dpi-200");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const revokeUrls = () => {
    cleanupUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    cleanupUrlsRef.current = [];
  };

  useEffect(() => {
    return () => revokeUrls();
  }, []);

  const activePreset =
    PNG_DPI_PRESETS.find((p) => p.id === presetId) || PNG_DPI_PRESETS[1];

  const runConvert = async (fileToProcess = selectedFile, dpiOverride) => {
    if (!fileToProcess) return;
    const targetDpi = dpiOverride || activePreset.dpi;
    setError(null);
    revokeUrls();
    setResult(null);
    setIsBusy(true);
    setProgress({ stage: "starting", percent: 5, message: "Reading PDF pages..." });

    try {
      const res = await convertPdfToPngs(fileToProcess, {
        dpi: targetDpi,
        onProgress: setProgress,
      });
      cleanupUrlsRef.current = [res.zipUrl, ...res.pages.map((p) => p.url)];
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to convert PDF to PNG.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleFilePick = (file) => {
    if (!file) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setSelectedFile(file);
    runConvert(file, activePreset.dpi);
  };

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={PNG_DPI_PRESETS}
        selectedId={presetId}
        onSelect={(p) => setPresetId(p.id)}
      />

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to convert to lossless PNG"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-8 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          {selectedFile ? selectedFile.name : "Upload PDF to render lossless PNG images"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Selected quality: {activePreset.label} — crisp text for admit cards &amp; certificates
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-50"
          >
            {selectedFile ? "Choose Another PDF" : "Upload PDF File"}
          </button>
          {selectedFile && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => runConvert(selectedFile, activePreset.dpi)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Re-render at {activePreset.dpi} DPI
            </button>
          )}
        </div>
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

      {result && !isBusy && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <FileImage className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span className="text-xs font-bold text-slate-900">
                Rendered {result.pages.length} Lossless PNG Page
                {result.pages.length > 1 ? "s" : ""}
              </span>
            </div>
            <a
              href={result.zipUrl}
              download={result.zipFilename}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
              <span>Download All as ZIP ({result.zipSizeKB} KB)</span>
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.pages.map((p) => (
              <div
                key={p.pageNumber}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-3"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      Page {p.pageNumber}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {p.widthPx}×{p.heightPx}px
                    </span>
                  </div>
                  <img
                    src={p.url}
                    alt={`PNG page ${p.pageNumber}`}
                    className="h-44 w-full rounded border border-slate-200 bg-white object-contain"
                  />
                </div>

                <div className="mt-3 space-y-2">
                  <div className="inline-flex items-center gap-1 rounded-md border border-[#16A34A]/35 bg-[#DCFCE7] px-2 py-0.5 font-mono tabular-nums text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {p.sizeKB} KB • Lossless PNG ({activePreset.dpi} DPI)
                    </span>
                  </div>
                  <a
                    href={p.url}
                    download={p.filename}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#D97706] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B45309]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download Page {p.pageNumber}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
