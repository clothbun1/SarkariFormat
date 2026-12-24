import { useState } from "react";
import { AlertCircle, CheckCircle2, Download, Upload } from "lucide-react";

const ROSE_DROPZONE_THEME = {
  borderHover:
    "border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/30",
  borderDrag: "border-indigo-500 bg-indigo-50/40",
  iconBg: "bg-indigo-50 text-indigo-600",
  btn: "bg-indigo-600 hover:bg-indigo-700 shadow-sm",
};

const ACCENT_STYLES = {
  rose: ROSE_DROPZONE_THEME,
  indigo: ROSE_DROPZONE_THEME,
  emerald: ROSE_DROPZONE_THEME,
  blue: ROSE_DROPZONE_THEME,
};

/**
 * Iconic Smallpdf-inspired dropzone with rounded-3xl dashed card and prominent CTA.
 */
export function SmallpdfDropzone({
  onFiles,
  onClick,
  disabled = false,
  ctaText = "Choose File",
  dropHint = "Drop your photo or signature here — or paste (Ctrl+V) directly",
  supportText = "Supports JPG, PNG, PDF up to 25 MB",
  privacyNote = "Your photos stay on your device—everything runs right inside your browser.",
  selectedTitle = null,
  accent = "rose",
  compact = false,
  multiple = false,
  sampleActionLabel = null,
  onSampleClick = null,
  children,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const theme = ACCENT_STYLES[accent] || ACCENT_STYLES.rose;

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || !onFiles) return;
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;
    onFiles(multiple ? Array.from(files) : files[0]);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-lg border border-dashed text-center transition-colors ${
          compact ? "p-6 sm:p-8" : "p-8 sm:p-10"
        } ${isDragging ? theme.borderDrag : theme.borderHover}`}
      >
        <div
          className={`mx-auto flex items-center justify-center rounded-lg ${theme.iconBg} ${
            compact ? "h-12 w-12" : "h-14 w-14"
          }`}
        >
          <Upload
            className={compact ? "h-5 w-5 shrink-0" : "h-6 w-6 shrink-0"}
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </div>

        {selectedTitle && (
          <p className="mt-3 truncate text-sm font-bold text-slate-900">
            {selectedTitle}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              compact ? "px-6 py-3 text-sm" : "px-8 py-4 text-base"
            } ${theme.btn}`}
          >
            <span>{ctaText}</span>
          </button>
          {children}
        </div>

        <p className="mt-3 text-sm font-medium text-slate-700">{dropHint}</p>
        {sampleActionLabel && onSampleClick && (
          <p className="mt-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={onSampleClick}
              className="cursor-pointer text-xs font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 transition-colors hover:text-indigo-800 disabled:opacity-50"
            >
              {sampleActionLabel}
            </button>
          </p>
        )}
        <p className="mt-1 font-mono tabular-nums text-xs text-slate-600">{supportText}</p>
      </div>
      {privacyNote && (
        <p className="mt-2.5 text-center text-xs text-slate-600">{privacyNote}</p>
      )}
    </div>
  );
}

/**
 * Live "Form Acceptance" status card shown after an image or PDF is processed.
 */
export function FormAcceptanceCard({
  targetLabel,
  resultLabel,
  isValid = true,
  rangeBounds = null,
  metaLine = null,
  downloadUrl = null,
  downloadFilename = null,
  downloadText = "Download File",
}) {
  const status = rangeBounds?.status || (isValid ? "safe" : "too_low");

  const cardTheme =
    status === "safe"
      ? "border-[#16A34A]/35 bg-[#DCFCE7]"
      : status === "too_large"
        ? "border-[#DC2626]/35 bg-[#FEE2E2]"
        : "border-amber-200 bg-amber-50/80";

  const iconTheme =
    status === "safe"
      ? "bg-[#16A34A]"
      : status === "too_large"
        ? "bg-[#DC2626]"
        : "bg-amber-500";

  const titleTheme =
    status === "safe"
      ? "text-emerald-900"
      : status === "too_large"
        ? "text-red-900"
        : "text-amber-950";

  let markerPct = 50;
  let safeLeftPct = 0;
  let safeRightPct = 80;
  if (rangeBounds && rangeBounds.maxKB > 0) {
    const scaleMax = Math.max(
      rangeBounds.maxKB * 1.25,
      rangeBounds.sizeKB * 1.05
    );
    markerPct = Math.max(2, Math.min(98, (rangeBounds.sizeKB / scaleMax) * 100));
    safeLeftPct = Math.min(90, (rangeBounds.minKB / scaleMax) * 100);
    safeRightPct = Math.min(98, (rangeBounds.maxKB / scaleMax) * 100);
  }

  return (
    <div
      role={status === "safe" ? "status" : "alert"}
      className={`rounded-lg border p-4 transition-colors ${cardTheme}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${iconTheme}`}
          >
            {status === "safe" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            {targetLabel && (
              <p className="font-mono tabular-nums text-xs font-medium text-slate-600">{targetLabel}</p>
            )}
            <p className={`font-mono tabular-nums text-sm font-bold ${titleTheme}`}>{resultLabel}</p>
            {metaLine && <p className="font-mono tabular-nums text-[11px] text-slate-600">{metaLine}</p>}
          </div>
        </div>

        {downloadUrl && (
          <a
            href={downloadUrl}
            download={downloadFilename || undefined}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#B45309]"
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{downloadText}</span>
          </a>
        )}
      </div>

      {rangeBounds && (
        <div className="mt-3 border-t border-slate-200/70 pt-2.5">
          <div className="mb-1 flex items-center justify-between font-mono tabular-nums text-[10px] font-bold text-slate-600">
            <span>Min: {rangeBounds.minKB} KB</span>
            <span className={titleTheme}>
              {status === "safe"
                ? `Ready (${rangeBounds.sizeKB} KB)`
                : status === "too_low"
                  ? `Too small (${rangeBounds.sizeKB} KB)`
                  : `Too large (${rangeBounds.sizeKB} KB)`}
            </span>
            <span>Max: {rangeBounds.maxKB} KB</span>
          </div>
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              style={{
                left: `${safeLeftPct}%`,
                width: `${Math.max(4, safeRightPct - safeLeftPct)}%`,
              }}
              className="absolute inset-y-0 bg-emerald-200"
            />
            <div
              style={{ left: `${markerPct}%` }}
              className={`absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-full ring-2 ring-white ${iconTheme}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
