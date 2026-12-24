import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  FilePlus2,
  Trash2,
} from "lucide-react";
import { mergePdfFiles } from "../../utils/pdfTools";
import { validatePdfFile } from "../../utils/fileValidation";
import {
  ExamPresetStrip,
  PdfProgressBar,
  PdfResultBadge,
} from "./PdfUiShared";

const MERGE_PRESETS = [
  {
    id: "none",
    label: "No Compression",
    specSummary: "Keep Original Quality",
    maxKB: null,
  },
  {
    id: "bpsc-100",
    label: "Max 100 KB",
    specSummary: "Shrink under 100 KB",
    maxKB: 100,
    targetKB: 90,
  },
  {
    id: "upsc-nta-300",
    label: "Max 300 KB",
    specSummary: "Shrink under 300 KB",
    maxKB: 300,
    targetKB: 250,
  },
  {
    id: "rrb-400",
    label: "Max 400 KB",
    specSummary: "Shrink under 400 KB",
    maxKB: 400,
    targetKB: 350,
  },
  {
    id: "custom",
    label: "Custom KB",
    specSummary: "Set your own max KB",
    maxKB: null,
  },
];

export default function MergePdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [selectedPresetId, setSelectedPresetId] = useState("none");
  const [customKB, setCustomKB] = useState(250);
  const [pdfItems, setPdfItems] = useState([]);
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
    MERGE_PRESETS.find((p) => p.id === selectedPresetId) || MERGE_PRESETS[0];

  const effectiveMaxKB =
    selectedPresetId === "custom" ? Math.max(15, customKB) : activePreset.maxKB;

  const handleAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    const valid = [];
    let firstError = null;
    for (const f of incoming) {
      const check = validatePdfFile(f);
      if (check.valid) valid.push(f);
      else if (!firstError) firstError = check.error;
    }
    if (valid.length === 0) {
      setError(firstError || "Please select valid .pdf files.");
      return;
    }
    setError(firstError);
    setResult(null);
    const items = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      name: file.name,
      sizeKB: Number((file.size / 1024).toFixed(1)),
    }));
    setPdfItems((prev) => [...prev, ...items]);
  };

  const moveItem = (index, direction) => {
    setPdfItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    setResult(null);
  };

  const removeItem = (index) => {
    setPdfItems((prev) => prev.filter((_, idx) => idx !== index));
    setResult(null);
  };

  const handleMerge = async () => {
    if (pdfItems.length < 2) {
      setError("Please add at least 2 PDF files to merge.");
      return;
    }
    setError(null);
    setIsBusy(true);
    setProgress({ stage: "starting", percent: 5, message: "Reading PDFs locally..." });

    try {
      const res = await mergePdfFiles(pdfItems, {
        maxKB: effectiveMaxKB,
        targetKB:
          selectedPresetId === "custom"
            ? Math.round(effectiveMaxKB * 0.88)
            : activePreset.targetKB,
        grayscaleEnhance: selectedPresetId === "bpsc-100",
        onProgress: setProgress,
      });

      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to merge PDFs.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={MERGE_PRESETS}
        selectedId={selectedPresetId}
        onSelect={(p) => setSelectedPresetId(p.id)}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="application/pdf,.pdf"
        aria-label="Upload PDFs to merge"
        className="hidden"
        onChange={(e) => {
          handleAddFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-7 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FilePlus2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          Upload 2 or more PDF files to combine
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Ideal for combining multi-semester marksheets or front + back IDs
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-4 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-50"
        >
          Add PDF Files ({pdfItems.length} added)
        </button>
      </div>

      {pdfItems.length > 0 && (
        <div className="space-y-2.5 border-t border-slate-200 pt-4">
          <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Merge Order ({pdfItems.length} files)
          </h3>

          <ul className="divide-y divide-slate-100">
            {pdfItems.map((item, idx) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {idx + 1}. {item.name}
                  </p>
                  <p className="font-mono tabular-nums text-[11px] text-slate-500">{item.sizeKB} KB</p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move PDF ${idx + 1} up`}
                    disabled={idx === 0 || isBusy}
                    onClick={() => moveItem(idx, -1)}
                    className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move PDF ${idx + 1} down`}
                    disabled={idx === pdfItems.length - 1 || isBusy}
                    onClick={() => moveItem(idx, 1)}
                    className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove PDF ${idx + 1}`}
                    disabled={isBusy}
                    onClick={() => removeItem(idx)}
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
            disabled={isBusy || pdfItems.length < 2}
            onClick={handleMerge}
            className="mt-2 w-full rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
          >
            Merge {pdfItems.length} PDF{pdfItems.length > 1 ? "s" : ""}
            {effectiveMaxKB ? ` (Under ${effectiveMaxKB} KB)` : ""}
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
              limitText={
                effectiveMaxKB ? `Max ${effectiveMaxKB} KB` : "Original Quality"
              }
            />
            <p className="font-mono tabular-nums text-xs text-slate-600">
              Combined {result.pageCount} pages • Total inputs {result.originalKB} KB →{" "}
              <strong className="text-indigo-700">{result.compressedKB} KB</strong>
            </p>
          </div>
          <a
            href={result.url}
            download={
              effectiveMaxKB
                ? `sarkariformat-merged-${effectiveMaxKB}kb.pdf`
                : "sarkariformat-merged.pdf"
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Merged PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
