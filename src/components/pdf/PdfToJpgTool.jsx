import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileImage, FileUp } from "lucide-react";
import { convertPdfToJpgs } from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { ExamPresetStrip, PdfProgressBar } from "./PdfUiShared";

const PDF_TO_JPG_PRESETS = [
  {
    id: "mppsc-passbook",
    label: "150 DPI (20–200 KB)",
    specSummary: "20–200 KB (Target 120 KB) • 150 DPI",
    minKB: 20,
    maxKB: 200,
    targetKB: 120,
    dpi: 150,
    noCap: false,
  },
  {
    id: "general-200dpi",
    label: "200 DPI (50–200 KB)",
    specSummary: "50–200 KB • 200 DPI",
    minKB: 50,
    maxKB: 200,
    targetKB: 140,
    dpi: 200,
    noCap: false,
  },
  {
    id: "high-res-300dpi",
    label: "High-Res Study/Print",
    specSummary: "300 DPI • No KB Cap",
    minKB: 0,
    maxKB: 0,
    targetKB: 0,
    dpi: 300,
    noCap: true,
  },
  {
    id: "custom",
    label: "Custom KB",
    specSummary: "Set custom Min/Max KB",
    minKB: 20,
    maxKB: 200,
    targetKB: 110,
    dpi: 200,
    noCap: false,
  },
];

export default function PdfToJpgTool() {
  const inputRef = useRef(null);
  const prevUrlsRef = useRef([]);

  const [selectedPresetId, setSelectedPresetId] = useState("mppsc-passbook");
  const [customMinKB, setCustomMinKB] = useState(20);
  const [customKB, setCustomKB] = useState(200);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [pages, setPages] = useState([]);

  useEffect(() => {
    return () => {
      prevUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const activePreset =
    PDF_TO_JPG_PRESETS.find((p) => p.id === selectedPresetId) ||
    PDF_TO_JPG_PRESETS[0];

  const effectiveMinKB =
    selectedPresetId === "custom" ? Math.max(5, customMinKB) : activePreset.minKB;
  const effectiveMaxKB =
    selectedPresetId === "custom"
      ? Math.max(effectiveMinKB, customKB)
      : activePreset.maxKB;

  const runConvert = async (fileToProcess = selectedFile) => {
    if (!fileToProcess) return;
    setError(null);
    setIsBusy(true);
    setProgress({ stage: "starting", percent: 5, message: "Reading PDF pages..." });

    try {
      const converted = await convertPdfToJpgs(fileToProcess, {
        dpi: activePreset.dpi,
        minKB: effectiveMinKB,
        maxKB: effectiveMaxKB,
        targetKB:
          selectedPresetId === "custom"
            ? Math.round((effectiveMinKB + effectiveMaxKB) / 2)
            : activePreset.targetKB,
        noCap: activePreset.noCap,
        onProgress: setProgress,
      });

      prevUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      prevUrlsRef.current = converted.map((p) => p.url);
      setPages(converted);
    } catch (err) {
      setError(
        err?.message ||
          "Could not convert this PDF. If it is password-protected, unlock it first."
      );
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
    setPages([]);
    runConvert(file);
  };

  const handleDownloadAll = () => {
    pages.forEach((p, idx) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = p.url;
        a.download = p.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, idx * 180);
    });
  };

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={PDF_TO_JPG_PRESETS}
        selectedId={selectedPresetId}
        onSelect={(p) => setSelectedPresetId(p.id)}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
        customMinKB={customMinKB}
        onCustomMinKBChange={setCustomMinKB}
        showMinMaxCustom
      />

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to convert to JPG"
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
          {selectedFile ? selectedFile.name : "Upload a PDF to convert pages to JPG"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Output spec: {activePreset.label} ({activePreset.specSummary})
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
              onClick={() => runConvert(selectedFile)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Re-convert with Preset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {pages.length > 0 && !isBusy && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <FileImage className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span className="text-xs font-bold text-slate-900">
                Converted {pages.length} JPG Page{pages.length > 1 ? "s" : ""}
              </span>
            </div>
            {pages.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#B45309]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download All ({pages.length})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pages.map((p) => (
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
                    alt={`Converted page ${p.pageNumber}`}
                    className="h-44 w-full rounded border border-slate-200 bg-white object-contain"
                  />
                </div>

                <div className="mt-3 space-y-2">
                  <div className="inline-flex items-center gap-1 rounded-md border border-[#16A34A]/35 bg-[#DCFCE7] px-2 py-0.5 font-mono tabular-nums text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {p.sizeKB} KB
                      {!activePreset.noCap
                        ? ` (${effectiveMinKB}–${effectiveMaxKB} KB)`
                        : " (300 DPI)"}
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
