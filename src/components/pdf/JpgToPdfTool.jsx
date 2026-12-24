import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  ImagePlus,
  Trash2,
} from "lucide-react";
import { imagesToCompressedPdf } from "../../utils/pdfTools";
import { validateImageFile } from "../../utils/fileValidation";
import {
  ExamPresetStrip,
  PdfProgressBar,
  PdfResultBadge,
} from "./PdfUiShared";

const JPG_TO_PDF_PRESETS = [
  {
    id: "bpsc-100",
    label: "Max 100 KB",
    specSummary: "High compression • A4",
    maxKB: 100,
    minKB: 0,
    targetKB: 90,
  },
  {
    id: "nta-upsc-300",
    label: "Max 300 KB",
    specSummary: "50–300 KB • A4",
    maxKB: 300,
    minKB: 50,
    targetKB: 220,
  },
  {
    id: "rrb-400",
    label: "Max 400 KB",
    specSummary: "Clear quality • A4",
    maxKB: 400,
    minKB: 0,
    targetKB: 350,
  },
  {
    id: "custom",
    label: "Custom Target KB",
    specSummary: "Set your own KB cap",
    maxKB: null,
    minKB: 0,
    targetKB: null,
  },
];

export default function JpgToPdfTool() {
  const inputRef = useRef(null);
  const prevPdfUrlRef = useRef(null);

  const [selectedPresetId, setSelectedPresetId] = useState("bpsc-100");
  const [customKB, setCustomKB] = useState(200);
  const [grayscaleEnhance, setGrayscaleEnhance] = useState(false);
  const [images, setImages] = useState([]);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (prevPdfUrlRef.current) URL.revokeObjectURL(prevPdfUrlRef.current);
      images.forEach((img) => URL.revokeObjectURL(img.url));
    };
  }, []);

  const activePreset =
    JPG_TO_PDF_PRESETS.find((p) => p.id === selectedPresetId) ||
    JPG_TO_PDF_PRESETS[0];

  const effectiveMaxKB =
    selectedPresetId === "custom" ? Math.max(15, customKB) : activePreset.maxKB;

  const handleAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    const valid = [];
    let firstError = null;
    for (const f of incoming) {
      const check = validateImageFile(f);
      if (check.valid) valid.push(f);
      else if (!firstError) firstError = check.error;
    }
    if (valid.length === 0) {
      setError(firstError || "Please select valid JPG, PNG, or WebP images.");
      return;
    }
    setError(firstError);
    setResult(null);
    const nextItems = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...nextItems]);
  };

  const moveImage = (index, direction) => {
    setImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    setResult(null);
  };

  const deleteImage = (index) => {
    setImages((prev) => {
      const removed = prev[index];
      if (removed) URL.revokeObjectURL(removed.url);
      return prev.filter((_, idx) => idx !== index);
    });
    setResult(null);
  };

  const handleBuildPdf = async () => {
    if (images.length === 0) return;
    setError(null);
    setIsBusy(true);
    setProgress({ stage: "starting", percent: 5, message: "Starting A4 PDF layout..." });

    try {
      const res = await imagesToCompressedPdf(images, {
        maxKB: effectiveMaxKB,
        minKB: activePreset.minKB || 0,
        targetKB:
          selectedPresetId === "custom"
            ? Math.round(effectiveMaxKB * 0.88)
            : activePreset.targetKB,
        grayscaleEnhance,
        onProgress: setProgress,
      });

      if (prevPdfUrlRef.current) URL.revokeObjectURL(prevPdfUrlRef.current);
      prevPdfUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to generate PDF from images.");
    } finally {
      setIsBusy(false);
    }
  };

  const limitText =
    activePreset.minKB > 0
      ? `Allowed: ${activePreset.minKB}–${effectiveMaxKB} KB`
      : `Max ${effectiveMaxKB} KB`;

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={JPG_TO_PDF_PRESETS}
        selectedId={selectedPresetId}
        onSelect={(p) => setSelectedPresetId(p.id)}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        aria-label="Upload images to convert to PDF"
        className="hidden"
        onChange={(e) => {
          handleAddFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-7 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <ImagePlus className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          Add Aadhaar front/back, marksheets, or certificate photos
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Auto-fits each image onto standard A4 (210 × 297 mm) • Target: {limitText}
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-4 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-50"
        >
          Add Images ({images.length} added)
        </button>
      </div>

      {images.length > 0 && (
        <div className="space-y-2.5 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Page Order ({images.length} pages)
            </h3>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={grayscaleEnhance}
                onChange={(e) => setGrayscaleEnhance(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-indigo-300 text-indigo-600"
              />
              <span>Grayscale Scan Enhance</span>
            </label>
          </div>

          <ul className="divide-y divide-slate-100">
            {images.map((item, idx) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={item.url}
                    alt={`Page ${idx + 1}`}
                    className="h-12 w-10 shrink-0 rounded border border-slate-200 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">
                      Page {idx + 1}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.name}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move page ${idx + 1} up`}
                    disabled={idx === 0 || isBusy}
                    onClick={() => moveImage(idx, -1)}
                    className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move page ${idx + 1} down`}
                    disabled={idx === images.length - 1 || isBusy}
                    onClick={() => moveImage(idx, 1)}
                    className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete page ${idx + 1}`}
                    disabled={isBusy}
                    onClick={() => deleteImage(idx)}
                    className="rounded border border-[#DC2626]/35 p-1.5 text-[#DC2626] hover:bg-[#FEE2E2] disabled:opacity-35"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleBuildPdf}
            className="mt-2 w-full rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
          >
            Convert {images.length} Image{images.length > 1 ? "s" : ""} to A4 PDF
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {result && !isBusy && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <PdfResultBadge
              hitTarget={result.hitTarget}
              sizeKB={result.compressedKB}
              limitText={limitText}
            />
            <p className="font-mono tabular-nums text-xs text-slate-600">
              A4 PDF • {result.pageCount} pages • {result.compressedKB} KB
            </p>
          </div>
          <a
            href={result.url}
            download={`sarkariformat-a4-${effectiveMaxKB}kb.pdf`}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download A4 PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
