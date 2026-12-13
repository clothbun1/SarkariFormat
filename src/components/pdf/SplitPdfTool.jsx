import { useEffect, useRef, useState } from "react";
import { Archive, Download, FileUp, Scissors } from "lucide-react";
import {
  parseSplitRanges,
  renderPdfThumbnails,
  splitPdfDocument,
} from "../../utils/pdfTools";
import {
  ExamPresetStrip,
  PdfProgressBar,
  PdfResultBadge,
} from "./PdfUiShared";

const SPLIT_CAP_PRESETS = [
  {
    id: "original",
    label: "Original Quality",
    specSummary: "Lossless PDF split",
    maxKB: null,
  },
  {
    id: "bpsc-100",
    label: "Under 100 KB (BPSC)",
    specSummary: "Auto-compress each ≤100 KB",
    maxKB: 100,
  },
  {
    id: "upsc-nta-300",
    label: "Under 300 KB (UPSC/NTA)",
    specSummary: "Auto-compress each ≤300 KB",
    maxKB: 300,
  },
  {
    id: "custom",
    label: "Custom KB",
    specSummary: "Set max KB per split PDF",
    maxKB: null,
  },
];

export default function SplitPdfTool() {
  const inputRef = useRef(null);
  const cleanupUrlsRef = useRef([]);

  const [capPresetId, setCapPresetId] = useState("original");
  const [customKB, setCustomKB] = useState(150);
  const [splitMode, setSplitMode] = useState("every"); // "range" | "every"
  const [rangeInput, setRangeInput] = useState("1-2, 3");
  const [pdfData, setPdfData] = useState(null); // { name, numPages, bytes, thumbnails }
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const revokePreviousOutputs = () => {
    cleanupUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    cleanupUrlsRef.current = [];
  };

  useEffect(() => {
    return () => revokePreviousOutputs();
  }, []);

  const activeCap =
    SPLIT_CAP_PRESETS.find((p) => p.id === capPresetId) || SPLIT_CAP_PRESETS[0];
  const effectiveMaxKB =
    capPresetId === "custom" ? Math.max(20, customKB) : activeCap.maxKB;

  const handleFilePick = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setError("Please select a valid .pdf file.");
      return;
    }

    setError(null);
    revokePreviousOutputs();
    setResult(null);
    setPdfData(null);
    setIsBusy(true);
    setProgress({ stage: "thumbnails", percent: 5, message: "Loading PDF pages..." });

    try {
      const rendered = await renderPdfThumbnails(file, {
        onProgress: setProgress,
      });
      setPdfData({
        name: file.name,
        ...rendered,
      });
      if (rendered.numPages >= 2) {
        setRangeInput(`1, 2${rendered.numPages > 2 ? `-${rendered.numPages}` : ""}`);
      } else {
        setRangeInput("1");
      }
    } catch (err) {
      setError(err?.message || "Could not read PDF pages.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSplit = async () => {
    if (!pdfData) return;
    setError(null);

    let groups;
    if (splitMode === "every") {
      groups = Array.from({ length: pdfData.numPages }, (_, idx) => ({
        label: `Page ${idx + 1}`,
        slug: `page-${idx + 1}`,
        pageIndices: [idx],
      }));
    } else {
      const parsed = parseSplitRanges(rangeInput, pdfData.numPages);
      if (parsed.error) {
        setError(parsed.error);
        return;
      }
      groups = parsed.groups;
    }

    revokePreviousOutputs();
    setResult(null);
    setIsBusy(true);
    setProgress({ stage: "splitting", percent: 5, message: "Splitting PDF locally..." });

    try {
      const res = await splitPdfDocument(pdfData.bytes, pdfData.name, {
        groups,
        maxKB: effectiveMaxKB,
        onProgress: setProgress,
      });
      cleanupUrlsRef.current = [
        res.zipUrl,
        ...res.items.map((item) => item.url),
      ];
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to split PDF.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={SPLIT_CAP_PRESETS}
        selectedId={capPresetId}
        onSelect={(p) => setCapPresetId(p.id)}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
      />

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to split"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50/40 px-5 py-7 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          {pdfData
            ? `${pdfData.name} (${pdfData.numPages} pages)`
            : "Upload combined certificate PDF to split"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Separate 10th marksheet, caste, domicile &amp; ID scans into individual PDFs
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-rose-200/50 hover:bg-rose-700 disabled:opacity-50"
        >
          {pdfData ? "Choose Another PDF" : "Upload Multi-Page PDF"}
        </button>
      </div>

      {isBusy && <PdfProgressBar progress={progress} />}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {pdfData && !isBusy && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          {/* Page Thumbnails Strip */}
          <div>
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Page Reference ({pdfData.numPages} pages)
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6">
              {pdfData.thumbnails.map((thumb) => (
                <div
                  key={thumb.pageNumber}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-center"
                >
                  <img
                    src={thumb.dataUrl}
                    alt={`Page ${thumb.pageNumber}`}
                    className="h-24 w-full rounded bg-white object-contain"
                  />
                  <span className="mt-1 block text-[11px] font-bold text-slate-700">
                    Page {thumb.pageNumber}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Split Mode Switcher */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSplitMode("every")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  splitMode === "every"
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-rose-200 bg-rose-50/40 text-slate-700 hover:bg-rose-100/60"
                }`}
              >
                Extract Every Page as Separate PDF
              </button>
              <button
                type="button"
                onClick={() => setSplitMode("range")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  splitMode === "range"
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-rose-200 bg-rose-50/40 text-slate-700 hover:bg-rose-100/60"
                }`}
              >
                Split by Custom Range
              </button>
            </div>

            {splitMode === "range" && (
              <div>
                <label
                  htmlFor="split-range-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Custom Page Ranges (comma-separated, e.g.{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                    1-2, 3, 4-5
                  </code>
                  )
                </label>
                <input
                  id="split-range-input"
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  placeholder="1-2, 3, 4-5"
                  className="mt-1.5 w-full rounded-lg border border-rose-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none sm:max-w-md"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleSplit}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-rose-200/50 hover:bg-rose-700 sm:w-auto"
            >
              <Scissors className="h-4 w-4" aria-hidden="true" />
              <span>
                Split PDF Now
                {effectiveMaxKB ? ` (Under ${effectiveMaxKB} KB each)` : ""}
              </span>
            </button>
          </div>
        </div>
      )}

      {result && !isBusy && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                Created {result.items.length} Split PDF
                {result.items.length > 1 ? "s" : ""}
              </h3>
              <p className="text-[11px] text-slate-500">
                Download individually or grab all together in one ZIP
              </p>
            </div>
            <a
              href={result.zipUrl}
              download={result.zipFilename}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-rose-200/50 hover:bg-rose-700"
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
              <span>Download All as ZIP ({result.zipSizeKB} KB)</span>
            </a>
          </div>

          <ul className="divide-y divide-slate-100">
            {result.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900">
                    {item.label} —{" "}
                    <code className="font-mono text-[11px] text-slate-600">
                      {item.filename}
                    </code>
                  </p>
                  <PdfResultBadge
                    hitTarget={item.hitTarget}
                    sizeKB={item.sizeKB}
                    limitText={
                      effectiveMaxKB
                        ? `Max ${effectiveMaxKB} KB`
                        : `${item.pageCount} page${item.pageCount > 1 ? "s" : ""}`
                    }
                  />
                </div>
                <a
                  href={item.url}
                  download={item.filename}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download PDF</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
