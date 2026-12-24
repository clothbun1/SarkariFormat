import { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Download,
  FileAudio,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  convertSingleFile,
  detectExtension,
  getAllowedTargetsForExt,
} from "../utils/universalConverter";

const POPULAR_CONVERSIONS = [
  { label: "PNG → JPG", from: "png", to: "jpg" },
  { label: "WebP → PNG", from: "webp", to: "png" },
  { label: "SVG → PNG", from: "svg", to: "png" },
  { label: "JPG → PDF", from: "jpg", to: "pdf" },
  { label: "PDF → DOCX", from: "pdf", to: "docx" },
  { label: "PDF → XLSX", from: "pdf", to: "xlsx" },
  { label: "DOCX → PDF", from: "docx", to: "pdf" },
  { label: "XLSX → CSV", from: "xlsx", to: "csv" },
  { label: "CSV → JSON", from: "csv", to: "json" },
  { label: "Audio → WAV", from: "mp3", to: "wav" },
  { label: "ZIP → Extract", from: "zip", to: "extract-zip" },
];

const FEATURED_CATEGORIES = [
  {
    icon: ImageIcon,
    title: "Image Converter",
    formats: "JPG, PNG, WebP, BMP, SVG, ICO, PDF",
    detail: "Batch convert images, resize width, tune JPG/WebP quality, or build Windows .ico icons.",
  },
  {
    icon: FileText,
    title: "Document & Office Converter",
    formats: "PDF, DOCX, PPTX, TXT, MD, HTML",
    detail: "Convert Word, PowerPoint, Markdown & HTML to PDF, or export PDF pages to Word & PPTX.",
  },
  {
    icon: FileSpreadsheet,
    title: "Spreadsheet & Data Converter",
    formats: "XLSX, CSV, TSV, JSON, HTML Table",
    detail: "Transform Excel sheets, CSVs, TSVs, and JSON datasets back and forth cleanly.",
  },
  {
    icon: FileAudio,
    title: "Audio & Archive Tools",
    formats: "MP3 / OGG / M4A → WAV • ZIP Pack/Unpack",
    detail: "Decode audio to lossless WAV via Web Audio API, or bundle/extract .zip archives locally.",
  },
];

export default function ConverterTab() {
  const inputRef = useRef(null);
  const cleanupUrlsRef = useRef([]);

  const [sourceHint, setSourceHint] = useState("png");
  const [globalTarget, setGlobalTarget] = useState("jpg");
  const [quality, setQuality] = useState(0.9);
  const [maxWidth, setMaxWidth] = useState(0);

  const [queue, setQueue] = useState([]); // { id, file, name, ext, sizeKB, target, status, outputs, error }
  const [isBusy, setIsBusy] = useState(false);
  const [bundleZipUrl, setBundleZipUrl] = useState("");

  const revokeAll = () => {
    cleanupUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    cleanupUrlsRef.current = [];
  };

  useEffect(() => {
    return () => revokeAll();
  }, []);

  const handleSelectPreset = (from, to) => {
    setSourceHint(from);
    setGlobalTarget(to);
    setQueue((prev) =>
      prev.map((item) => {
        const allowed = getAllowedTargetsForExt(item.ext);
        return {
          ...item,
          target: allowed.includes(to) ? to : allowed[0] || item.target,
          status: "ready",
          outputs: [],
          error: null,
        };
      })
    );
  };

  const handleAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    setBundleZipUrl("");

    const added = incoming.map((file, idx) => {
      const ext = detectExtension(file.name);
      const allowed = getAllowedTargetsForExt(ext);
      const pickedTarget = allowed.includes(globalTarget)
        ? globalTarget
        : allowed[0] || "zip";

      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        name: file.name,
        ext,
        sizeKB: Number((file.size / 1024).toFixed(1)),
        allowedTargets: allowed,
        target: pickedTarget,
        status: "ready",
        outputs: [],
        error: null,
      };
    });

    setQueue((prev) => [...prev, ...added]);
  };

  const handleConvertAll = async () => {
    if (!queue.length) return;
    setIsBusy(true);
    setBundleZipUrl("");

    const nextQueue = [...queue];
    const allGeneratedOutputs = [];

    for (let i = 0; i < nextQueue.length; i += 1) {
      const item = nextQueue[i];
      nextQueue[i] = { ...item, status: "converting", error: null };
      setQueue([...nextQueue]);

      try {
        const outs = await convertSingleFile(item.file, item.target, {
          quality,
          maxWidth,
        });
        outs.forEach((o) => {
          cleanupUrlsRef.current.push(o.url);
          allGeneratedOutputs.push(o);
        });
        nextQueue[i] = {
          ...nextQueue[i],
          status: "done",
          outputs: outs,
        };
      } catch (err) {
        nextQueue[i] = {
          ...nextQueue[i],
          status: "error",
          error: err?.message || "Conversion failed",
        };
      }
      setQueue([...nextQueue]);
    }

    if (allGeneratedOutputs.length > 1) {
      const zip = new JSZip();
      for (const out of allGeneratedOutputs) {
        zip.file(out.name, out.blob);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const zipUrl = URL.createObjectURL(zipBlob);
      cleanupUrlsRef.current.push(zipUrl);
      setBundleZipUrl(zipUrl);
    }

    setIsBusy(false);
  };

  const handlePackFilesAsZip = async () => {
    if (!queue.length) return;
    setIsBusy(true);
    try {
      const zip = new JSZip();
      for (const item of queue) {
        zip.file(item.name, item.file);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      cleanupUrlsRef.current.push(url);
      setBundleZipUrl(url);
    } finally {
      setIsBusy(false);
    }
  };

  const hintTargets = getAllowedTargetsForExt(sourceHint);

  return (
    <div className="space-y-6">
      {/* CloudConvert-inspired Header & Format Pair Selector */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Universal File Converter
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Convert images, PDFs, Office docs (Word, Excel, PowerPoint), CSV/JSON, audio &amp; ZIP archives right inside your browser.
            </p>
          </div>
          <div
            role="status"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-indigo-600" strokeWidth={1.5} />
            <span>Zero Server Uploads — 100% Client-Side</span>
          </div>
        </div>

        {/* CloudConvert-style Convert X to Y bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm font-bold text-slate-800">
            <span>Convert</span>
            <select
              aria-label="Source format"
              value={sourceHint}
              onChange={(e) => {
                const nextFrom = e.target.value;
                const nextAllowed = getAllowedTargetsForExt(nextFrom);
                setSourceHint(nextFrom);
                setGlobalTarget(nextAllowed[0] || "pdf");
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-slate-900"
            >
              {[
                "png", "jpg", "webp", "svg", "bmp", "ico",
                "pdf", "docx", "pptx", "xlsx", "csv", "tsv", "json", "md", "html", "txt",
                "mp3", "wav", "ogg", "m4a", "zip",
              ].map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
            <span>to</span>
            <select
              aria-label="Target format"
              value={globalTarget}
              onChange={(e) => {
                const nextTo = e.target.value;
                setGlobalTarget(nextTo);
                setQueue((prev) =>
                  prev.map((item) => ({
                    ...item,
                    target: item.allowedTargets.includes(nextTo) ? nextTo : item.target,
                    status: "ready",
                    outputs: [],
                  }))
                );
              }}
              className="rounded-lg border border-indigo-300 bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-indigo-700"
            >
              {hintTargets.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700">
            <label className="inline-flex items-center gap-1.5">
              <span>Quality:</span>
              <select
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs"
              >
                <option value={0.95}>95% (Best)</option>
                <option value={0.9}>90% (High)</option>
                <option value={0.75}>75% (Balanced)</option>
                <option value={0.55}>55% (Compact)</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>Max Width (px):</span>
              <input
                type="number"
                min="0"
                max="8000"
                placeholder="Original"
                value={maxWidth || ""}
                onChange={(e) => setMaxWidth(Number(e.target.value) || 0)}
                className="w-24 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
          </div>
        </div>

        {/* Popular CloudConvert-style Quick Pair Pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Popular:
          </span>
          {POPULAR_CONVERSIONS.map((pair) => {
            const active = sourceHint === pair.from && globalTarget === pair.to;
            return (
              <button
                key={pair.label}
                type="button"
                onClick={() => handleSelectPreset(pair.from, pair.to)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                }`}
              >
                {pair.label}
              </button>
            );
          })}
        </div>

        {/* File Picker Dropzone */}
        <input
          ref={inputRef}
          type="file"
          multiple
          aria-label="Select files to convert"
          className="hidden"
          onChange={(e) => {
            handleAddFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleAddFiles(e.dataTransfer?.files);
          }}
          className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-indigo-300 bg-[#FFFFFF] px-6 py-10 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Upload className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-900">
            Drop files here — or click to select from your device
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Supports batch conversion of Images, PDFs, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), CSV/JSON, Audio &amp; ZIP
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-4 rounded-lg bg-[#D97706] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            {queue.length > 0 ? "Add More Files" : "Select Files"}
          </button>
        </div>

        {/* Conversion Queue */}
        {queue.length > 0 && (
          <div className="mt-5 space-y-3">
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {queue.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-slate-200 bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-700">
                        {item.ext || "file"}
                      </span>
                      <span className="truncate text-xs font-bold text-slate-900">
                        {item.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        ({item.sizeKB} KB)
                      </span>
                    </div>
                    {item.error && (
                      <p className="mt-1 text-[11px] font-medium text-[#DC2626]">
                        {item.error}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    <select
                      aria-label={`Target format for ${item.name}`}
                      value={item.target}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQueue((prev) =>
                          prev.map((q) =>
                            q.id === item.id ? { ...q, target: val, status: "ready", outputs: [] } : q
                          )
                        );
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold uppercase text-slate-900"
                    >
                      {item.allowedTargets.map((fmt) => (
                        <option key={fmt} value={fmt}>
                          {fmt}
                        </option>
                      ))}
                    </select>

                    {item.status === "done" &&
                      item.outputs.map((out) => (
                        <a
                          key={out.url}
                          href={out.url}
                          download={out.name}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#16A34A]/35 bg-[#DCFCE7] px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-[#DCFCE7]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{out.name} ({out.sizeKB} KB)</span>
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      ))}

                    <button
                      type="button"
                      onClick={() =>
                        setQueue((prev) => prev.filter((q) => q.id !== item.id))
                      }
                      aria-label={`Remove ${item.name}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-indigo-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleConvertAll}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${isBusy ? "animate-spin" : ""}`} />
                  <span>{isBusy ? "Converting..." : `Convert ${queue.length} File(s)`}</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handlePackFilesAsZip}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300"
                >
                  <Archive className="h-4 w-4" />
                  <span>Pack Uploaded Files into .ZIP</span>
                </button>
              </div>

              {bundleZipUrl && (
                <a
                  href={bundleZipUrl}
                  download="sarkariformat-converted.zip"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#15803D]"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Bundle (.ZIP)</span>
                </a>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Supported Formats Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURED_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <div
              key={cat.title}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-indigo-700">
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <h2 className="font-display text-sm font-bold text-slate-900">
                  {cat.title}
                </h2>
              </div>
              <p className="font-mono text-[11px] font-semibold text-indigo-700">
                {cat.formats}
              </p>
              <p className="text-xs leading-relaxed text-slate-600">{cat.detail}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
