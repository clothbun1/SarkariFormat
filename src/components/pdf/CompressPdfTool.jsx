import { useEffect, useRef, useState } from "react";
import { Download, FileUp, Sparkles } from "lucide-react";
import { compressPdfFile } from "../../utils/pdfTools";
import {
  ExamPresetStrip,
  PdfProgressBar,
  PdfResultBadge,
} from "./PdfUiShared";

const COMPRESS_PRESETS = [
  {
    id: "bpsc-100",
    label: "BPSC CCE Certificates",
    specSummary: "Max 100 KB • A4 • Grayscale",
    maxKB: 100,
    minKB: 0,
    targetKB: 90,
    defaultGrayscale: true,
    note: "10th, Domicile & Caste Certificates",
  },
  {
    id: "nta-upsc-300",
    label: "NTA / UPSC Certs",
    specSummary: "50–300 KB (Target 220 KB) • A4",
    maxKB: 300,
    minKB: 50,
    targetKB: 220,
    defaultGrayscale: false,
    note: "NEET/JEE/CUET & UPSC PwBD/Category Certificates",
  },
  {
    id: "rrb-400",
    label: "RRB SC/ST Pass",
    specSummary: "Max 400 KB • A4",
    maxKB: 400,
    minKB: 0,
    targetKB: 350,
    defaultGrayscale: false,
    note: "Railways Free Travel Pass & Caste Certificate",
  },
  {
    id: "general-200",
    label: "General 200 KB",
    specSummary: "Max 200 KB • A4",
    maxKB: 200,
    minKB: 0,
    targetKB: 180,
    defaultGrayscale: false,
  },
  {
    id: "general-500",
    label: "General 500 KB",
    specSummary: "Max 500 KB • A4",
    maxKB: 500,
    minKB: 0,
    targetKB: 450,
    defaultGrayscale: false,
  },
  {
    id: "custom",
    label: "Custom KB",
    specSummary: "Set your own max KB",
    maxKB: null,
    minKB: 0,
    targetKB: null,
    defaultGrayscale: false,
  },
];

export default function CompressPdfTool({ initialPresetId = "bpsc-100" }) {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [selectedPresetId, setSelectedPresetId] = useState(initialPresetId);
  const [customKB, setCustomKB] = useState(150);
  const [grayscaleEnhance, setGrayscaleEnhance] = useState(
    initialPresetId === "bpsc-100"
  );

  useEffect(() => {
    if (initialPresetId) {
      setSelectedPresetId(initialPresetId);
      setGrayscaleEnhance(initialPresetId === "bpsc-100");
    }
  }, [initialPresetId]);
  const [selectedFile, setSelectedFile] = useState(null);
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
    COMPRESS_PRESETS.find((p) => p.id === selectedPresetId) ||
    COMPRESS_PRESETS[0];

  const effectiveMaxKB =
    selectedPresetId === "custom" ? Math.max(15, customKB) : activePreset.maxKB;

  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    if (preset.id === "bpsc-100") {
      setGrayscaleEnhance(true);
    } else {
      setGrayscaleEnhance(Boolean(preset.defaultGrayscale));
    }
  };

  const runCompression = async (fileToProcess = selectedFile) => {
    if (!fileToProcess) return;
    setError(null);
    setIsBusy(true);
    setProgress({ stage: "starting", percent: 5, message: "Reading PDF locally..." });

    try {
      const res = await compressPdfFile(fileToProcess, {
        maxKB: effectiveMaxKB,
        minKB: activePreset.minKB || 0,
        targetKB:
          selectedPresetId === "custom"
            ? Math.round(effectiveMaxKB * 0.88)
            : activePreset.targetKB,
        grayscaleEnhance,
        onProgress: setProgress,
      });

      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(
        err?.message ||
          "Could not compress this PDF. If it is password-protected, unlock it first."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleFilePick = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setError("Please select a valid .pdf file.");
      return;
    }
    setSelectedFile(file);
    setResult(null);
    runCompression(file);
  };

  const limitText =
    activePreset.minKB > 0
      ? `Allowed: ${activePreset.minKB}–${effectiveMaxKB} KB`
      : `Max ${effectiveMaxKB} KB`;

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={COMPRESS_PRESETS}
        selectedId={selectedPresetId}
        onSelect={handleSelectPreset}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
      />

      {/* Grayscale Document Enhance Toggle */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-slate-900">
              Grayscale / Document Enhance
            </p>
            <p className="text-[11px] text-slate-500">
              Turns shadowed paper white and sharpens dark text — recommended for
              tight 100 KB BPSC certificate scans.
            </p>
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 select-none">
          <input
            type="checkbox"
            checked={grayscaleEnhance}
            onChange={(e) => setGrayscaleEnhance(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900"
          />
          <span className="text-xs font-semibold text-slate-700">
            {grayscaleEnhance ? "Enabled" : "Off"}
          </span>
        </label>
      </div>

      {/* Upload Box */}
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to compress"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-blue-900">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          {selectedFile ? selectedFile.name : "Select a PDF certificate or marksheet"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Target: {activePreset.label} ({limitText})
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {selectedFile ? "Choose Another PDF" : "Upload PDF File"}
          </button>
          {selectedFile && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => runCompression(selectedFile)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Re-compress with Current Preset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {result && !isBusy && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <PdfResultBadge
                hitTarget={result.hitTarget}
                sizeKB={result.compressedKB}
                limitText={limitText}
              />
              <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                <span>
                  Original: <strong className="text-slate-900">{result.originalKB} KB</strong>
                </span>
                <span>•</span>
                <span>
                  Compressed: <strong className="text-blue-900">{result.compressedKB} KB</strong>
                </span>
                <span>•</span>
                <span>
                  Pages: <strong className="text-slate-900">{result.pageCount}</strong>
                </span>
              </div>
            </div>

            <a
              href={result.url}
              download={`${selectedFile.name.replace(/\.pdf$/i, "")}-${effectiveMaxKB}kb.pdf`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Compressed PDF</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
