import { useEffect, useRef, useState } from "react";
import { Download, Eye, EyeOff, FileUp, Lock, ShieldCheck } from "lucide-react";
import { protectPdfWithPassword } from "../../utils/pdfAdvancedTools";
import { validatePdfFile } from "../../utils/fileValidation";
import { PdfProgressBar } from "./PdfUiShared";

export default function ProtectPdfTool() {
  const inputRef = useRef(null);
  const prevUrlRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);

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

  const handleProtect = async (e) => {
    e?.preventDefault();
    if (!selectedFile) {
      setError("Please upload a PDF file first.");
      return;
    }
    if (!password) {
      setError("Please enter a password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setIsBusy(true);
    setProgress({ stage: "encrypting", percent: 45, message: "Encrypting PDF locally (RC4-128)..." });

    try {
      const bytes = new Uint8Array(await selectedFile.arrayBuffer());
      const res = await protectPdfWithPassword(bytes, {
        userPassword: password,
        allowPrint,
        allowCopy,
      });
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = res.url;
      setResult(res);
    } catch (err) {
      setError(err?.message || "Could not protect this PDF.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  return (
    <form onSubmit={handleProtect} className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF to password-protect"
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
          {selectedFile ? selectedFile.name : "Upload PDF to lock with a password"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Applies standard 128-bit PDF encryption right inside your browser. Your password is never transmitted.
        </p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-3 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
        >
          {selectedFile ? "Choose Another PDF" : "Select PDF"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Set Open Password</label>
          <div className="relative mt-1">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-500"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Confirm Password</label>
          <input
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-700 sm:col-span-2">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={allowPrint}
              onChange={(e) => setAllowPrint(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span>Allow Printing</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={allowCopy}
              onChange={(e) => setAllowCopy(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span>Allow Copying Text/Images</span>
          </label>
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
          <Lock className="h-4 w-4" />
          <span>Protect PDF with Password</span>
        </button>
      </div>

      {result && !isBusy && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A34A]/35 bg-[#DCFCE7] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
            <ShieldCheck className="h-4 w-4 text-[#15803D]" />
            <span>Password-Protected PDF Ready ({result.sizeKB} KB • {result.pageCount} pages)</span>
          </div>
          <a
            href={result.url}
            download={`${selectedFile.name.replace(/\.pdf$/i, "")}-protected.pdf`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Protected PDF</span>
          </a>
        </div>
      )}
    </form>
  );
}
