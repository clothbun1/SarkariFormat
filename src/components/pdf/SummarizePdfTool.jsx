import { useEffect, useRef, useState } from "react";
import { BookOpenText, Check, Copy, Download, FileUp } from "lucide-react";
import { extractPdfTextAndSummary } from "../../utils/pdfAdvancedTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function SummarizePdfTool() {
  const inputRef = useRef(null);
  const prevTxtUrlRef = useRef(null);

  const [fileName, setFileName] = useState("");
  const [summaryData, setSummaryData] = useState(null);
  const [txtUrl, setTxtUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      if (prevTxtUrlRef.current) URL.revokeObjectURL(prevTxtUrlRef.current);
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
    setSummaryData(null);
    setFileName(file.name);
    setIsBusy(true);
    setProgress({ stage: "extracting", percent: 10, message: "Analyzing PDF text locally..." });

    try {
      const res = await extractPdfTextAndSummary(file, { onProgress: setProgress });
      setSummaryData(res);

      const reportText = [
        `SUMMARY: ${file.name}`,
        `Pages: ${res.numPages} | Words: ${res.wordCount} | Est. Read Time: ${res.readingMinutes} min`,
        res.topKeywords.length ? `Key Terms: ${res.topKeywords.join(", ")}` : "",
        "",
        "KEY TAKEAWAYS:",
        ...(res.summarySentences.length
          ? res.summarySentences.map((s, idx) => `${idx + 1}. ${s}`)
          : ["No selectable text detected (PDF may be a scanned image)."]),
        "",
        "FULL EXTRACTED TEXT:",
        res.fullText || "(Empty)",
      ].join("\n");

      const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
      if (prevTxtUrlRef.current) URL.revokeObjectURL(prevTxtUrlRef.current);
      prevTxtUrlRef.current = URL.createObjectURL(blob);
      setTxtUrl(prevTxtUrlRef.current);
    } catch (err) {
      setError(err?.message || "Failed to summarize PDF.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  const handleCopySummary = async () => {
    if (!summaryData) return;
    const text = summaryData.summarySentences.join("\n\n") || summaryData.fullText;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard denials
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to summarize"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-7 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/30">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          {fileName ? fileName : "Upload PDF to extract key highlights & summary"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Extracts key points, top keywords, word count &amp; full text privately in your browser.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
        >
          {fileName ? "Summarize Another PDF" : "Select PDF"}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {summaryData && !isBusy && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <BookOpenText className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Document Summary</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700">
                {summaryData.numPages} Pages • {summaryData.wordCount} Words • ~{summaryData.readingMinutes} min read
              </span>
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              {txtUrl && (
                <a
                  href={txtUrl}
                  download={`${fileName.replace(/\.pdf$/i, "")}-summary.txt`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#D97706] px-3 py-1 text-xs font-bold text-white hover:bg-[#B45309]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .TXT</span>
                </a>
              )}
            </div>
          </div>

          {!summaryData.hasSelectableText ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              No selectable text was found in this PDF (it appears to contain scanned images only).
            </p>
          ) : (
            <>
              {summaryData.topKeywords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-600 uppercase">Key Terms:</span>
                  {summaryData.topKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                  Key Highlights
                </h3>
                {summaryData.summarySentences.length > 0 ? (
                  <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-800 sm:text-sm">
                    {summaryData.summarySentences.map((sentence, i) => (
                      <li key={i}>{sentence}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-600">{summaryData.fullText.slice(0, 500)}</p>
                )}
              </div>

              <details className="rounded-lg border border-slate-200 bg-white p-4">
                <summary className="cursor-pointer text-xs font-bold text-slate-800">
                  View Full Extracted Text ({summaryData.wordCount} words)
                </summary>
                <pre className="mt-3 max-h-72 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                  {summaryData.fullText}
                </pre>
              </details>
            </>
          )}
        </div>
      )}
    </div>
  );
}
