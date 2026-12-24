import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, FilePlus2, RefreshCw, Trash2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import {
  buildDocxBlob,
  extractDocxLines,
  extractPptxSlides,
  extractXlsxRows,
  renderStructuredContentToPdfBlob,
} from "../../utils/officeDocs";
import {
  convertPdfToExcelFiles,
  convertPdfToPptxFile,
  extractPdfTextAndSummary,
} from "../../utils/pdfAdvancedTools";
import { convertPdfToJpgs, convertPdfToPngs, formatKB } from "../../utils/pdfTools";
import { loadImage } from "../../utils/imageProcessor";
import { PdfProgressBar } from "./PdfUiShared";

function getFileExt(name = "") {
  return (name.split(".").pop() || "").toLowerCase();
}

function parseCsvRows(text = "") {
  return String(text)
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .map((line) => line.split(",").map((c) => c.trim()));
}

export default function PdfConverterTool() {
  const inputRef = useRef(null);
  const cleanupUrlsRef = useRef([]);

  const [mode, setMode] = useState("to-pdf"); // "to-pdf" | "from-pdf"
  const [files, setFiles] = useState([]);
  const [fromPdfTarget, setFromPdfTarget] = useState("docx"); // docx | xlsx | pptx | jpg | png | txt
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [outputs, setOutputs] = useState([]); // [{ name, url, sizeKB, label }]

  const revokeUrls = () => {
    cleanupUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    cleanupUrlsRef.current = [];
  };

  useEffect(() => {
    return () => revokeUrls();
  }, []);

  const handleAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    setError(null);
    setOutputs([]);
    const accepted = incoming.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      name: file.name,
      ext: getFileExt(file.name),
      sizeKB: formatKB(file.size),
    }));
    if (mode === "from-pdf") {
      const pdfOnly = accepted.filter((a) => a.ext === "pdf");
      if (!pdfOnly.length) {
        setError("In 'From PDF' mode, please select a .pdf file.");
        return;
      }
      setFiles([pdfOnly[0]]);
    } else {
      setFiles((prev) => [...prev, ...accepted]);
    }
  };

  const moveFile = (idx, delta) => {
    setFiles((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const convertToCombinedPdf = async () => {
    if (!files.length) {
      setError("Add at least one PDF, image, Word (.docx), Excel (.xlsx/.csv), or PowerPoint (.pptx) file.");
      return;
    }

    setError(null);
    setIsBusy(true);
    revokeUrls();
    setOutputs([]);
    setProgress({ stage: "converting", percent: 10, message: "Converting files locally..." });

    try {
      const masterPdf = await PDFDocument.create();

      for (let i = 0; i < files.length; i += 1) {
        const entry = files[i];
        setProgress({
          stage: "converting",
          percent: Math.round(((i + 0.5) / files.length) * 85),
          message: `Processing ${entry.name} (${i + 1}/${files.length})...`,
        });

        const ext = entry.ext;

        if (ext === "pdf") {
          const srcDoc = await PDFDocument.load(await entry.file.arrayBuffer());
          const copied = await masterPdf.copyPages(srcDoc, srcDoc.getPageIndices());
          copied.forEach((p) => masterPdf.addPage(p));
        } else if (["jpg", "jpeg", "png", "webp", "bmp", "svg", "gif"].includes(ext)) {
          const img = await loadImage(entry.file);
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth || 1000;
          canvas.height = img.naturalHeight || 1000;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          const jpgBlob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.92));
          const embedded = await masterPdf.embedJpg(await jpgBlob.arrayBuffer());
          const page = masterPdf.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, {
            x: 0,
            y: 0,
            width: embedded.width,
            height: embedded.height,
          });
        } else if (ext === "docx") {
          const { paragraphs } = await extractDocxLines(await entry.file.arrayBuffer());
          const docPdfBlob = await renderStructuredContentToPdfBlob({
            title: entry.name,
            sections: [{ heading: "Word Document", lines: paragraphs }],
          });
          const srcDoc = await PDFDocument.load(await docPdfBlob.arrayBuffer());
          const copied = await masterPdf.copyPages(srcDoc, srcDoc.getPageIndices());
          copied.forEach((p) => masterPdf.addPage(p));
        } else if (ext === "xlsx" || ext === "csv" || ext === "tsv") {
          let sections = [];
          if (ext === "xlsx") {
            const sheets = await extractXlsxRows(await entry.file.arrayBuffer());
            sections = sheets.map((s) => ({ heading: s.name, rows: s.rows }));
          } else {
            const rawText = await entry.file.text();
            sections = [{ heading: entry.name, rows: parseCsvRows(rawText) }];
          }
          const sheetPdfBlob = await renderStructuredContentToPdfBlob({
            title: entry.name,
            sections,
            landscape: true,
          });
          const srcDoc = await PDFDocument.load(await sheetPdfBlob.arrayBuffer());
          const copied = await masterPdf.copyPages(srcDoc, srcDoc.getPageIndices());
          copied.forEach((p) => masterPdf.addPage(p));
        } else if (ext === "pptx") {
          const slides = await extractPptxSlides(await entry.file.arrayBuffer());
          const pptPdfBlob = await renderStructuredContentToPdfBlob({
            title: entry.name,
            landscape: true,
            sections: slides.map((s) => ({
              heading: `Slide ${s.slideNumber}: ${s.title}`,
              lines: s.lines,
              pageBreakBefore: s.slideNumber > 1,
            })),
          });
          const srcDoc = await PDFDocument.load(await pptPdfBlob.arrayBuffer());
          const copied = await masterPdf.copyPages(srcDoc, srcDoc.getPageIndices());
          copied.forEach((p) => masterPdf.addPage(p));
        } else if (["txt", "md", "json", "html", "htm"].includes(ext)) {
          const rawText = await entry.file.text();
          const txtPdfBlob = await renderStructuredContentToPdfBlob({
            title: entry.name,
            sections: [{ lines: rawText.split(/\r?\n/) }],
          });
          const srcDoc = await PDFDocument.load(await txtPdfBlob.arrayBuffer());
          const copied = await masterPdf.copyPages(srcDoc, srcDoc.getPageIndices());
          copied.forEach((p) => masterPdf.addPage(p));
        } else {
          throw new Error(
            `Unsupported format ".${ext}". Supported: PDF, JPG, PNG, WebP, SVG, DOCX, XLSX, CSV, PPTX, TXT.`
          );
        }
      }

      const outBytes = await masterPdf.save();
      const outBlob = new Blob([outBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(outBlob);
      cleanupUrlsRef.current = [url];
      const base = files[0].name.replace(/\.[^.]+$/, "");
      setOutputs([
        {
          name: files.length > 1 ? `${base}-converted-bundle.pdf` : `${base}.pdf`,
          url,
          sizeKB: formatKB(outBlob.size),
          label: `${masterPdf.getPageCount()} page(s)`,
        },
      ]);
    } catch (err) {
      setError(err?.message || "Conversion failed.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  const convertFromPdf = async () => {
    const entry = files[0];
    if (!entry || entry.ext !== "pdf") {
      setError("Please select a .pdf file to convert.");
      return;
    }

    setError(null);
    setIsBusy(true);
    revokeUrls();
    setOutputs([]);
    setProgress({ stage: "converting", percent: 15, message: "Converting PDF locally..." });

    try {
      const base = entry.name.replace(/\.pdf$/i, "");
      if (fromPdfTarget === "docx") {
        const res = await extractPdfTextAndSummary(entry.file, { onProgress: setProgress });
        const paragraphs = res.pages.flatMap((p) => [
          `--- Page ${p.pageNumber} ---`,
          ...p.lines,
        ]);
        const docxBlob = await buildDocxBlob(paragraphs, base);
        const url = URL.createObjectURL(docxBlob);
        cleanupUrlsRef.current = [url];
        setOutputs([
          {
            name: `${base}.docx`,
            url,
            sizeKB: formatKB(docxBlob.size),
            label: `${res.numPages} page(s) exported to Word`,
          },
        ]);
      } else if (fromPdfTarget === "xlsx") {
        const res = await convertPdfToExcelFiles(entry.file, { onProgress: setProgress });
        cleanupUrlsRef.current = [res.xlsxUrl];
        setOutputs([
          {
            name: `${base}.xlsx`,
            url: res.xlsxUrl,
            sizeKB: res.xlsxKB,
            label: `${res.rowCount} rows exported to Excel`,
          },
        ]);
      } else if (fromPdfTarget === "pptx") {
        const res = await convertPdfToPptxFile(entry.file, { onProgress: setProgress });
        cleanupUrlsRef.current = [res.url];
        setOutputs([
          {
            name: `${base}.pptx`,
            url: res.url,
            sizeKB: res.sizeKB,
            label: `${res.slideCount} slides exported to PowerPoint`,
          },
        ]);
      } else if (fromPdfTarget === "txt") {
        const res = await extractPdfTextAndSummary(entry.file, { onProgress: setProgress });
        const txtBlob = new Blob([res.fullText || "(No selectable text)"], {
          type: "text/plain;charset=utf-8",
        });
        const url = URL.createObjectURL(txtBlob);
        cleanupUrlsRef.current = [url];
        setOutputs([
          {
            name: `${base}.txt`,
            url,
            sizeKB: formatKB(txtBlob.size),
            label: `${res.wordCount} words extracted`,
          },
        ]);
      } else if (fromPdfTarget === "jpg") {
        const res = await convertPdfToJpgs(entry.file, {
          dpi: 200,
          noCap: true,
          onProgress: setProgress,
        });
        const urls = [];
        const items = res.pages.map((p) => {
          urls.push(p.url);
          return {
            name: `${base}-page-${p.pageNumber}.jpg`,
            url: p.url,
            sizeKB: p.sizeKB,
            label: `Page ${p.pageNumber} JPG`,
          };
        });
        if (res.zipUrl) {
          urls.push(res.zipUrl);
          items.unshift({
            name: `${base}-jpg-pages.zip`,
            url: res.zipUrl,
            sizeKB: res.zipKB,
            label: `All ${res.pages.length} JPGs (.zip)`,
          });
        }
        cleanupUrlsRef.current = urls;
        setOutputs(items);
      } else if (fromPdfTarget === "png") {
        const res = await convertPdfToPngs(entry.file, {
          dpi: 200,
          onProgress: setProgress,
        });
        const urls = [];
        const items = res.pages.map((p) => {
          urls.push(p.url);
          return {
            name: `${base}-page-${p.pageNumber}.png`,
            url: p.url,
            sizeKB: p.sizeKB,
            label: `Page ${p.pageNumber} PNG`,
          };
        });
        if (res.zipUrl) {
          urls.push(res.zipUrl);
          items.unshift({
            name: `${base}-png-pages.zip`,
            url: res.zipUrl,
            sizeKB: res.zipKB,
            label: `All ${res.pages.length} PNGs (.zip)`,
          });
        }
        cleanupUrlsRef.current = urls;
        setOutputs(items);
      }
    } catch (err) {
      setError(err?.message || "PDF conversion failed.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("to-pdf");
              setFiles([]);
              setOutputs([]);
              setError(null);
            }}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
              mode === "to-pdf"
                ? "border-indigo-200 bg-indigo-100/80 text-indigo-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
            }`}
          >
            Files (PDF, Image, Word, Excel, PPT) → PDF
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("from-pdf");
              setFiles([]);
              setOutputs([]);
              setError(null);
            }}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
              mode === "from-pdf"
                ? "border-indigo-200 bg-indigo-100/80 text-indigo-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
            }`}
          >
            PDF → Word / Excel / PowerPoint / Images
          </button>
        </div>

        {mode === "from-pdf" && (
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <span>Convert PDF to:</span>
            <select
              value={fromPdfTarget}
              onChange={(e) => {
                setFromPdfTarget(e.target.value);
                setOutputs([]);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
            >
              <option value="docx">Word (.docx)</option>
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="pptx">PowerPoint (.pptx)</option>
              <option value="jpg">JPG Images</option>
              <option value="png">PNG Images</option>
              <option value="txt">Plain Text (.txt)</option>
            </select>
          </label>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple={mode === "to-pdf"}
        accept={
          mode === "from-pdf"
            ? "application/pdf,.pdf"
            : ".pdf,.jpg,.jpeg,.png,.webp,.bmp,.svg,.docx,.xlsx,.csv,.tsv,.pptx,.txt,.md,.json,.html"
        }
        aria-label="Upload files for PDF Converter"
        className="hidden"
        onChange={(e) => {
          handleAddFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-7 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FilePlus2 className="h-5 w-5" />
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          {mode === "to-pdf"
            ? "Add PDF, Image, Word (.docx), Excel (.xlsx/.csv), or PowerPoint (.pptx) files"
            : "Select a PDF file to convert into Word, Excel, PowerPoint, or Images"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          100% browser conversion — supports combining mixed documents &amp; images into one PDF.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
        >
          {files.length > 0 && mode === "to-pdf" ? "Add More Files" : "Select Files"}
        </button>
      </div>

      {files.length > 0 && (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {files.map((item, idx) => (
            <li key={item.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
              <div className="min-w-0">
                <span className="mr-2 rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 uppercase">
                  {item.ext}
                </span>
                <span className="truncate font-semibold text-slate-900">{item.name}</span>
                <span className="ml-2 font-mono text-[11px] text-slate-500">({item.sizeKB} KB)</span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {mode === "to-pdf" && (
                  <>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveFile(idx, -1)}
                      className="rounded border border-slate-200 p-1 text-slate-600 disabled:opacity-30"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === files.length - 1}
                      onClick={() => moveFile(idx, 1)}
                      className="rounded border border-slate-200 p-1 text-slate-600 disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((x) => x.id !== item.id))}
                  className="rounded border border-slate-200 p-1 text-slate-500 hover:text-indigo-600"
                  aria-label="Remove file"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-[#DC2626]/35 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {files.length > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={isBusy}
            onClick={mode === "to-pdf" ? convertToCombinedPdf : convertFromPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{mode === "to-pdf" ? "Convert & Merge to PDF" : `Convert PDF to ${fromPdfTarget.toUpperCase()}`}</span>
          </button>
        </div>
      )}

      {outputs.length > 0 && !isBusy && (
        <div className="space-y-2 rounded-xl border border-[#16A34A]/35 bg-[#DCFCE7] p-4">
          {outputs.map((out) => (
            <div key={out.url} className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-950">
                {out.name}{" "}
                <span className="font-mono font-medium text-emerald-800">
                  ({out.sizeKB} KB • {out.label})
                </span>
              </div>
              <a
                href={out.url}
                download={out.name}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B45309]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
