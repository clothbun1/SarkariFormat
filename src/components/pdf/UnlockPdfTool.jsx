import { useEffect, useRef, useState } from "react";
import { Download, Eye, EyeOff, Info, KeyRound, LockOpen } from "lucide-react";
import { unlockPdfFile } from "../../utils/pdfTools";
import {
  ExamPresetStrip,
  PdfProgressBar,
  PdfResultBadge,
} from "./PdfUiShared";

const UNLOCK_PRESETS = [
  {
    id: "unlocked-only",
    label: "Unlocked (High Clarity)",
    specSummary: "No KB cap • Password removed",
    maxKB: null,
  },
  {
    id: "bpsc-100",
    label: "Under 100 KB (BPSC)",
    specSummary: "Unlock + Compress ≤100 KB",
    maxKB: 100,
    targetKB: 90,
  },
  {
    id: "upsc-nta-300",
    label: "Under 300 KB (UPSC/NTA)",
    specSummary: "Unlock + Compress ≤300 KB",
    maxKB: 300,
    targetKB: 250,
  },
  {
    id: "custom",
    label: "Custom KB",
    specSummary: "Unlock + Custom max KB",
    maxKB: null,
  },
];

export default function UnlockPdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [selectedPresetId, setSelectedPresetId] = useState("unlocked-only");
  const [customKB, setCustomKB] = useState(150);
  const [selectedFile, setSelectedFile] = useState(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    UNLOCK_PRESETS.find((p) => p.id === selectedPresetId) || UNLOCK_PRESETS[0];

  const effectiveMaxKB =
    selectedPresetId === "custom" ? Math.max(15, customKB) : activePreset.maxKB;

  const handleUnlock = async (e) => {
    e?.preventDefault();
    if (!selectedFile) {
      setError("Please upload a password-protected PDF first.");
      return;
    }
    setError(null);
    setResult(null);
    setIsBusy(true);
    setProgress({
      stage: "starting",
      percent: 10,
      message: "Decrypting PDF locally in your browser...",
    });

    try {
      const res = await unlockPdfFile(selectedFile, {
        password,
        maxKB: effectiveMaxKB,
        targetKB:
          selectedPresetId === "custom"
            ? Math.round(effectiveMaxKB * 0.88)
            : activePreset.targetKB,
        onProgress: setProgress,
      });

      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(
        err?.message || "Failed to unlock PDF. Please verify your password."
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ExamPresetStrip
        presets={UNLOCK_PRESETS}
        selectedId={selectedPresetId}
        onSelect={(p) => setSelectedPresetId(p.id)}
        customKB={customKB}
        onCustomKBChange={setCustomKB}
      />

      {/* Helper Tip */}
      <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
        <p>
          <strong>Helper Tip:</strong> e-Aadhaar password is usually the{" "}
          <strong>first 4 letters of your name in CAPS + Birth Year</strong>,
          e.g., <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">SONU1998</code>.
          e-PAN password is usually your full DOB in <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">DDMMYYYY</code> format.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload locked PDF"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setSelectedFile(f);
            setError(null);
            setResult(null);
          }
          e.target.value = "";
        }}
      />

      <form
        onSubmit={handleUnlock}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-dashed border-rose-300 bg-rose-50/40 p-3.5">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">
              {selectedFile
                ? selectedFile.name
                : "1. Select locked e-Aadhaar / e-PAN / Bank PDF"}
            </p>
            <p className="text-[11px] text-slate-500">
              {selectedFile
                ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                : "Processed 100% locally — password never leaves your device"}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {selectedFile ? "Change PDF" : "Upload Locked PDF"}
          </button>
        </div>

        <div>
          <label
            htmlFor="pdf-unlock-password"
            className="block text-xs font-bold text-slate-700"
          >
            2. Enter PDF Password
          </label>
          <div className="relative mt-1.5 flex items-center">
            <KeyRound
              className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="pdf-unlock-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="e.g. SONU1998"
              className="w-full rounded-lg border border-rose-200 py-2 pr-10 pl-9 text-sm text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isBusy || !selectedFile}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-rose-200/50 hover:bg-rose-700 disabled:opacity-50"
        >
          <LockOpen className="h-4 w-4" aria-hidden="true" />
          <span>
            Unlock &amp; Rebuild Password-Free PDF
            {effectiveMaxKB ? ` (Under ${effectiveMaxKB} KB)` : ""}
          </span>
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {isBusy && <PdfProgressBar progress={progress} />}

      {result && !isBusy && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <PdfResultBadge
              hitTarget={result.hitTarget}
              sizeKB={result.outputKB}
              limitText={
                effectiveMaxKB
                  ? `Unlocked • Max ${effectiveMaxKB} KB`
                  : "Unlocked • Password Removed"
              }
            />
            <p className="text-xs text-slate-600">
              Pages: <strong>{result.pageCount}</strong> • Output Size:{" "}
              <strong className="text-rose-700">{result.outputKB} KB</strong>
            </p>
          </div>
          <a
            href={result.url}
            download={`${selectedFile.name.replace(/\.pdf$/i, "")}-unlocked.pdf`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-rose-200/50 hover:bg-rose-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Unlocked PDF</span>
          </a>
        </div>
      )}
    </div>
  );
}
