import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  FileUp,
  ImagePlus,
  PenTool,
} from "lucide-react";
import { renderSinglePdfPagePreview } from "../../utils/pdfTools";
import { signPdfDocument } from "../../utils/pdfAdvancedTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function SignPdfTool() {
  const pdfInputRef = useRef(null);
  const sigInputRef = useRef(null);
  const drawCanvasRef = useRef(null);
  const stageRef = useRef(null);
  const prevUrlRef = useRef(null);
  const isDrawingRef = useRef(false);

  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [previewUrl, setPreviewUrl] = useState("");

  const [inkColor, setInkColor] = useState("#1d4ed8");
  const [signatureDataUrl, setSignatureDataUrl] = useState("");
  const [xRatio, setXRatio] = useState(0.62);
  const [yRatio, setYRatio] = useState(0.8);
  const [widthRatio, setWidthRatio] = useState(0.24);
  const [stampAllPages, setStampAllPages] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  const loadPreview = async (bytes, pageNum) => {
    const preview = await renderSinglePdfPagePreview(bytes, pageNum);
    setNumPages(preview.numPages);
    setPreviewUrl(preview.dataUrl);
  };

  const handlePdfPick = async (file) => {
    if (!file) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError(null);
    setResult(null);
    setIsBusy(true);
    setProgress({ stage: "loading", percent: 25, message: "Loading PDF page preview..." });
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setPdfBytes(bytes);
      setFileName(file.name);
      setActivePage(1);
      await loadPreview(bytes, 1);
    } catch (err) {
      setError(err?.message || "Failed to load PDF.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  const getPointerPos = (e) => {
    const canvas = drawCanvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    isDrawingRef.current = true;
    const ctx = canvas.getContext("2d");
    const pos = getPointerPos(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const moveDraw = (e) => {
    if (!isDrawingRef.current || !drawCanvasRef.current) return;
    e.preventDefault();
    const ctx = drawCanvasRef.current.getContext("2d");
    const pos = getPointerPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawingRef.current || !drawCanvasRef.current) return;
    isDrawingRef.current = false;
    setSignatureDataUrl(drawCanvasRef.current.toDataURL("image/png"));
    setResult(null);
  };

  const clearCanvas = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureDataUrl("");
    setResult(null);
  };

  const handleSigImageUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSignatureDataUrl(reader.result);
        setResult(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStageClick = (e) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const rx = Math.max(0.02, Math.min(0.85, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0.02, Math.min(0.9, (e.clientY - rect.top) / rect.height));
    setXRatio(Number(rx.toFixed(3)));
    setYRatio(Number(ry.toFixed(3)));
  };

  const handleSignPdf = async () => {
    if (!pdfBytes) {
      setError("Please upload a PDF document first.");
      return;
    }
    if (!signatureDataUrl) {
      setError("Please draw your signature or upload a signature image.");
      return;
    }

    setError(null);
    setIsBusy(true);
    setProgress({ stage: "signing", percent: 50, message: "Embedding signature into PDF..." });
    try {
      const res = await signPdfDocument(pdfBytes, {
        signatureDataUrl,
        pageIndex: activePage - 1,
        xRatio,
        yRatio,
        widthRatio,
        stampAllPages,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Failed to sign PDF.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to sign"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handlePdfPick(f);
          e.target.value = "";
        }}
      />
      <input
        ref={sigInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label="Upload signature image"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSigImageUpload(f);
          e.target.value = "";
        }}
      />

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-indigo-300 bg-white px-5 py-6 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <FileUp className="h-5 w-5" />
        </div>
        <p className="mt-2 text-sm font-bold text-slate-900">
          {fileName ? `${fileName} (${numPages} pages)` : "Upload PDF to sign digitally"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Draw your signature below or upload an existing signature image, then click on the PDF to place it.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => pdfInputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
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

      {/* Signature Pad */}
      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <PenTool className="h-4 w-4 text-indigo-600" />
            <span>Draw Signature (or upload PNG/JPG)</span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: "Blue Ink", hex: "#1d4ed8" },
              { label: "Black Ink", hex: "#111827" },
            ].map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setInkColor(c.hex)}
                className={`rounded border px-2 py-1 text-[11px] font-semibold ${
                  inkColor === c.hex
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                {c.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => sigInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Upload Signature</span>
            </button>
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <canvas
          ref={drawCanvasRef}
          width={560}
          height={150}
          onMouseDown={startDraw}
          onMouseMove={moveDraw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={moveDraw}
          onTouchEnd={endDraw}
          className="h-32 w-full cursor-crosshair touch-none rounded-lg border border-slate-200 bg-white"
        />
      </div>

      {previewUrl && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              Click on the PDF page below to place your signature
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <span>Size:</span>
                <input
                  type="range"
                  min="0.1"
                  max="0.5"
                  step="0.02"
                  value={widthRatio}
                  onChange={(e) => setWidthRatio(Number(e.target.value))}
                  className="accent-indigo-600"
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={stampAllPages}
                  onChange={(e) => setStampAllPages(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Apply to all pages</span>
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={activePage <= 1}
                  onClick={() => {
                    const p = activePage - 1;
                    setActivePage(p);
                    loadPreview(pdfBytes, p);
                  }}
                  className="rounded border border-slate-200 bg-white p-1 text-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono text-xs font-semibold">
                  {activePage}/{numPages}
                </span>
                <button
                  type="button"
                  disabled={activePage >= numPages}
                  onClick={() => {
                    const p = activePage + 1;
                    setActivePage(p);
                    loadPreview(pdfBytes, p);
                  }}
                  className="rounded border border-slate-200 bg-white p-1 text-slate-700 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            ref={stageRef}
            onClick={handleStageClick}
            className="relative mx-auto max-w-2xl cursor-crosshair overflow-hidden rounded-lg border border-slate-200 bg-white"
          >
            <img src={previewUrl} alt={`PDF page ${activePage}`} className="block w-full select-none" />
            {signatureDataUrl && (
              <img
                src={signatureDataUrl}
                alt="Signature placement preview"
                style={{
                  left: `${xRatio * 100}%`,
                  top: `${yRatio * 100}%`,
                  width: `${widthRatio * 100}%`,
                }}
                className="pointer-events-none absolute border border-dashed border-indigo-500 bg-white/70"
              />
            )}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              disabled={isBusy || !signatureDataUrl}
              onClick={handleSignPdf}
              className="rounded-lg bg-[#D97706] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
            >
              Sign &amp; Generate PDF
            </button>
          </div>
        </div>
      )}

      {result && !isBusy && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A34A]/35 bg-[#DCFCE7] p-4">
          <p className="text-xs font-bold text-emerald-900">
            Signed PDF Ready ({result.sizeKB} KB • {result.pageCount} pages)
          </p>
          <a
            href={result.url}
            download={`${fileName.replace(/\.pdf$/i, "")}-signed.pdf`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Signed PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
