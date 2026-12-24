import { useEffect, useRef, useState } from "react";
import { Download, FileUp, Stamp } from "lucide-react";
import { watermarkPdfDocument } from "../../utils/pdfAdvancedTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function WatermarkPdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [text, setText] = useState("FOR OFFICIAL USE ONLY");
  const [layout, setLayout] = useState("diagonal");
  const [fontSize, setFontSize] = useState(42);
  const [opacity, setOpacity] = useState(0.22);
  const [colorHex, setColorHex] = useState("#4F46E5");

  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  const handleFilePick = (file) => {
    if (!file) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError(null);
    setResult(null);
    setSelectedFile(file);
  };

  const handleApply = async (e) => {
    e?.preventDefault();
    if (!selectedFile) {
      setError("Please upload a PDF file first.");
      return;
    }
    if (!text.trim()) {
      setError("Please enter watermark text.");
      return;
    }

    setError(null);
    setIsBusy(true);
    setProgress({ stage: "watermark", percent: 45, message: "Adding watermark to PDF pages..." });

    try {
      const bytes = new Uint8Array(await selectedFile.arrayBuffer());
      const res = await watermarkPdfDocument(bytes, {
        text,
        layout,
        fontSize,
        opacity,
        angle: -38,
        colorHex,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to watermark PDF.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  return (
    <form onSubmit={handleApply} className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to watermark"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-6 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" />
        </div>
        <p className="mt-2 text-sm font-bold text-slate-900">
          {selectedFile ? selectedFile.name : "Upload PDF to stamp a watermark"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Add diagonal, tiled, or footer watermark text to every page locally.
        </p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
        >
          {selectedFile ? "Choose Another PDF" : "Select PDF"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">Watermark Text</label>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Layout</label>
          <select
            value={layout}
            onChange={(e) => setLayout(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="diagonal">Diagonal Center</option>
            <option value="tiled">Tiled Grid</option>
            <option value="footer">Bottom Footer</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Color</label>
          <input
            type="color"
            value={colorHex}
            onChange={(e) => setColorHex(e.target.value)}
            className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Font Size ({fontSize} pt)
          </label>
          <input
            type="range"
            min="18"
            max="72"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="mt-2 w-full accent-indigo-600"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Opacity ({Math.round(opacity * 100)}%)
          </label>
          <input
            type="range"
            min="0.08"
            max="0.7"
            step="0.02"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="mt-2 w-full accent-indigo-600"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      <div className="flex justify-center">
        <button
          type="submit"
          disabled={isBusy || !selectedFile}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
        >
          <Stamp className="h-4 w-4" />
          <span>Add Watermark to PDF</span>
        </button>
      </div>

      {result && !isBusy && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A34A]/35 bg-[#DCFCE7] p-4">
          <p className="text-xs font-bold text-emerald-900">
            Watermarked PDF Ready ({result.sizeKB} KB • {result.pageCount} pages)
          </p>
          <a
            href={result.url}
            download={`${selectedFile.name.replace(/\.pdf$/i, "")}-watermarked.pdf`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      )}
    </form>
  );
}
