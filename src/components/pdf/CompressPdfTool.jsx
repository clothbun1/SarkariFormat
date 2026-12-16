import { useEffect, useRef, useState } from "react";
import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import { compressPdfFile } from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { ExamPresetStrip, PdfProgressBar } from "./PdfUiShared";
import { FormAcceptanceCard, SmallpdfDropzone } from "../SmallpdfDropzone";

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

export default function CompressPdfTool({
  initialPresetId = "bpsc-100",
  lockedPreset = null,
  onProcessedOutput = null,
}) {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [selectedPresetId, setSelectedPresetId] = useState(
    lockedPreset?.pdfPresetId || initialPresetId
  );
  const [customKB, setCustomKB] = useState(150);
  const [grayscaleEnhance, setGrayscaleEnhance] = useState(
    lockedPreset
      ? Boolean(lockedPreset.defaultGrayscale)
      : initialPresetId === "bpsc-100"
  );

  useEffect(() => {
    if (lockedPreset) {
      setSelectedPresetId(lockedPreset.pdfPresetId || initialPresetId);
      setGrayscaleEnhance(Boolean(lockedPreset.defaultGrayscale));
      return;
    }
    if (initialPresetId) {
      setSelectedPresetId(initialPresetId);
      setGrayscaleEnhance(initialPresetId === "bpsc-100");
    }
  }, [lockedPreset, initialPresetId]);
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

  const activePreset = lockedPreset
    ? {
        id: lockedPreset.pdfPresetId || "locked",
        label: lockedPreset.label,
        specSummary: lockedPreset.badge,
        maxKB: lockedPreset.maxKB,
        minKB: lockedPreset.minKB || 0,
        targetKB:
          lockedPreset.targetKB || Math.round((lockedPreset.maxKB || 200) * 0.85),
        defaultGrayscale: Boolean(lockedPreset.defaultGrayscale),
      }
    : COMPRESS_PRESETS.find((p) => p.id === selectedPresetId) ||
      COMPRESS_PRESETS[0];

  const effectiveMaxKB =
    !lockedPreset && selectedPresetId === "custom"
      ? Math.max(15, customKB)
      : activePreset.maxKB;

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
          !lockedPreset && selectedPresetId === "custom"
            ? Math.round(effectiveMaxKB * 0.88)
            : activePreset.targetKB,
        grayscaleEnhance,
        onProgress: setProgress,
      });

      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);

      if (onProcessedOutput && res?.blob) {
        onProcessedOutput({
          key: "pdf",
          id: "pdf",
          docType: `PDF Document (${activePreset.minKB > 0 ? `${activePreset.minKB}–${effectiveMaxKB} KB` : `Max ${effectiveMaxKB} KB`})`,
          widthPx: null,
          heightPx: null,
          dpi: 150,
          minKB: activePreset.minKB || 0,
          maxKB: effectiveMaxKB,
          filename: `${fileToProcess.name.replace(/\.pdf$/i, "")}-${effectiveMaxKB}kb.pdf`,
          blob: res.blob,
          sizeKB: res.compressedKB,
          isValid: res.hitTarget,
        });
      }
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
    const check = validatePdfFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setSelectedFile(file);
    setResult(null);
    runCompression(file);
  };

  const limitText =
    activePreset.minKB > 0
      ? `Allowed: ${activePreset.minKB}–${effectiveMaxKB} KB`
      : effectiveMaxKB >= 1024 && effectiveMaxKB % 1024 === 0
        ? `Under ${effectiveMaxKB / 1024} MB (${effectiveMaxKB} KB)`
        : `Under ${effectiveMaxKB} KB`;

  return (
    <div className="space-y-4">
      {lockedPreset ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
            <span>{lockedPreset.bannerLabel || lockedPreset.label}</span>
          </div>
          <span className="rounded-full border border-stone-200 bg-[#FAF8F5] px-3 py-1 font-mono text-[11px] font-semibold text-stone-700">
            {lockedPreset.badge} • PDF
          </span>
        </div>
      ) : (
        <ExamPresetStrip
          presets={COMPRESS_PRESETS}
          selectedId={selectedPresetId}
          onSelect={handleSelectPreset}
          customKB={customKB}
          onCustomKBChange={setCustomKB}
        />
      )}

      {/* Grayscale Document Enhance Toggle */}
      <div className="flex flex-col gap-2 border-b border-stone-200 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2">
          <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-stone-900">
              Grayscale / Document Enhance
            </p>
            <p className="text-[11px] text-stone-600">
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
            className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
          />
          <span className="text-xs font-semibold text-stone-700">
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

      <SmallpdfDropzone
        accent="rose"
        disabled={isBusy}
        selectedTitle={selectedFile ? selectedFile.name : null}
        ctaText={selectedFile ? "Choose Another PDF" : "Choose File"}
        dropHint="or drop your PDF certificate or marksheet here"
        supportText={`Supports PDF up to 25 MB • Target: ${activePreset.label} (${limitText})`}
        onClick={() => inputRef.current?.click()}
        onFiles={(f) => handleFilePick(f)}
      >
        {selectedFile && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => runCompression(selectedFile)}
            className="rounded-lg border border-stone-200 bg-white px-5 py-3 text-sm font-semibold text-stone-700 hover:border-rose-300 disabled:opacity-50"
          >
            Re-compress with Current Preset
          </button>
        )}
      </SmallpdfDropzone>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {result && !isBusy && (
        <FormAcceptanceCard
          targetLabel={`Target requirement: ${activePreset.label} (${limitText})`}
          isValid={result.hitTarget}
          resultLabel={
            result.hitTarget
              ? `Ready to upload — ${result.compressedKB} KB (fits ${activePreset.label}'s ${activePreset.minKB || 1}–${effectiveMaxKB} KB limit)`
              : `Too large — ${result.compressedKB} KB (must be under ${effectiveMaxKB} KB)`
          }
          metaLine={`Original: ${result.originalKB} KB • Compressed: ${result.compressedKB} KB • ${result.pageCount} page(s)`}
          downloadUrl={result.url}
          downloadFilename={`${selectedFile.name.replace(/\.pdf$/i, "")}-${effectiveMaxKB}kb.pdf`}
          downloadText="Download Compressed PDF"
        />
      )}
    </div>
  );
}
