import { useEffect, useRef, useState } from "react";
import { Download, FileUp, Presentation } from "lucide-react";
import { convertPdfToPptxFile } from "../../utils/pdfAdvancedTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function PdfToPptxTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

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
    setFileName(file.name);
    setIsBusy(true);
    setProgress({ stage: "rendering", percent: 10, message: "Converting PDF pages into slides..." });

    try {
      const res = await convertPdfToPptxFile(file, { onProgress: setProgress });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to convert PDF to PowerPoint.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to convert to PowerPoint"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-7 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          {fileName ? fileName : "Upload PDF to convert into editable-size PowerPoint (.pptx)"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Turns every PDF page into a crisp 16:9 PowerPoint slide locally in your browser.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
        >
          {fileName ? "Choose Another PDF" : "Select PDF"}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {result && !isBusy && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A34A]/35 bg-[#DCFCE7] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
            <Presentation className="h-4 w-4 text-[#15803D]" />
            <span>
              PowerPoint Ready ({result.slideCount} slides • {result.sizeKB} KB)
            </span>
          </div>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}.pptx`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PowerPoint (.pptx)</span>
          </a>
        </div>
      )}
    </div>
  );
}
