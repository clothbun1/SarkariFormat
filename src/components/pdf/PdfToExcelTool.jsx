import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, FileUp } from "lucide-react";
import { convertPdfToExcelFiles } from "../../utils/pdfAdvancedTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function PdfToExcelTool() {
  const inputRef = useRef(null);
  const cleanupRef = useRef([]);

  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  const revokeUrls = () => {
    cleanupRef.current.forEach((u) => URL.revokeObjectURL(u));
    cleanupRef.current = [];
  };

  useEffect(() => {
    return () => revokeUrls();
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
    revokeUrls();
    setFileName(file.name);
    setIsBusy(true);
    setProgress({ stage: "extracting", percent: 10, message: "Detecting tables & rows..." });

    try {
      const res = await convertPdfToExcelFiles(file, { onProgress: setProgress });
      cleanupRef.current = [res.xlsxUrl, res.csvUrl];
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to convert PDF to Excel.");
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
        aria-label="Upload PDF to convert to Excel"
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
          {fileName ? fileName : "Upload PDF to extract tables & spreadsheets (.xlsx / .csv)"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Groups PDF text coordinates into spreadsheet columns and generates an Excel workbook locally.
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
        <div className="space-y-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#15803D]" />
              <span className="text-xs font-bold text-slate-900">
                Extracted {result.rowCount} rows across {result.pageCount} sheet(s)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={result.xlsxUrl}
                download={`${fileName.replace(/\.pdf$/i, "")}.xlsx`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Excel (.xlsx • {result.xlsxKB} KB)</span>
              </a>
              <a
                href={result.csvUrl}
                download={`${fileName.replace(/\.pdf$/i, "")}.csv`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .CSV ({result.csvKB} KB)</span>
              </a>
            </div>
          </div>

          {result.previewRows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <tbody>
                  {result.previewRows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-slate-100 last:border-0">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-3 py-1.5 ${
                            rIdx === 0 ? "bg-indigo-50/60 font-bold text-slate-900" : "text-slate-700"
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
