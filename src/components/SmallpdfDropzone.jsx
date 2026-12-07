import { useState } from "react";
import { AlertTriangle, Check, Download, UploadCloud } from "lucide-react";

const ACCENT_STYLES = {
  indigo: {
    borderHover: "border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50/20",
    borderDrag: "border-indigo-500 bg-indigo-50/35",
    iconBg: "bg-indigo-50 text-indigo-600",
    btn: "bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30",
  },
  emerald: {
    borderHover: "border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50/20",
    borderDrag: "border-emerald-500 bg-emerald-50/35",
    iconBg: "bg-emerald-50 text-emerald-600",
    btn: "bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30",
  },
  blue: {
    borderHover: "border-blue-200 hover:border-blue-500 hover:bg-blue-50/20",
    borderDrag: "border-blue-500 bg-blue-50/35",
    iconBg: "bg-blue-50 text-blue-600",
    btn: "bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30",
  },
  rose: {
    borderHover: "border-rose-200 hover:border-rose-500 hover:bg-rose-50/20",
    borderDrag: "border-rose-500 bg-rose-50/35",
    iconBg: "bg-rose-50 text-rose-600",
    btn: "bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-500/20 hover:shadow-rose-500/30",
  },
};

/**
 * Iconic Smallpdf-inspired dropzone with rounded-3xl dashed card and prominent CTA.
 */
export function SmallpdfDropzone({
  onFiles,
  onClick,
  disabled = false,
  ctaText = "Choose File",
  dropHint = "or drop your photo / PDF here",
  supportText = "Supports JPG, PNG, PDF up to 25 MB",
  selectedTitle = null,
  accent = "indigo",
  compact = false,
  multiple = false,
  children,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const theme = ACCENT_STYLES[accent] || ACCENT_STYLES.indigo;

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || !onFiles) return;
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;
    onFiles(multiple ? Array.from(files) : files[0]);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`rounded-3xl border-2 border-dashed bg-white text-center transition-all duration-200 ${
        compact ? "p-6 sm:p-8" : "p-8 sm:p-12"
      } ${isDragging ? theme.borderDrag : theme.borderHover}`}
    >
      <div
        className={`mx-auto flex items-center justify-center rounded-2xl ${theme.iconBg} ${
          compact ? "h-12 w-12" : "h-14 w-14"
        }`}
      >
        <UploadCloud className={compact ? "h-6 w-6" : "h-7 w-7"} aria-hidden="true" />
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
          className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
            compact ? "px-6 py-3 text-sm" : "px-8 py-4 text-base"
          } ${theme.btn}`}
        >
          <span>{ctaText}</span>
        </button>
        {children}
      </div>

      <p className="mt-3 text-sm font-medium text-slate-700">{dropHint}</p>
      <p className="mt-1 text-xs text-slate-500">{supportText}</p>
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
      ? "border-emerald-200 bg-emerald-50/70"
      : status === "too_large"
        ? "border-red-200 bg-red-50/80"
        : "border-amber-200 bg-amber-50/80";

  const iconTheme =
    status === "safe"
      ? "bg-emerald-500"
      : status === "too_large"
        ? "bg-red-500"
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
      className={`rounded-2xl border p-4 transition-all ${cardTheme}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-xs ${iconTheme}`}
          >
            {status === "safe" ? (
              <Check className="h-4.5 w-4.5 stroke-[3]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            {targetLabel && (
              <p className="text-xs font-medium text-slate-600">{targetLabel}</p>
            )}
            <p className={`text-sm font-bold ${titleTheme}`}>{resultLabel}</p>
            {metaLine && <p className="text-[11px] text-slate-500">{metaLine}</p>}
          </div>
        </div>

        {downloadUrl && (
          <a
            href={downloadUrl}
            download={downloadFilename || undefined}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition-all hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{downloadText}</span>
          </a>
        )}
      </div>

      {rangeBounds && (
        <div className="mt-3 border-t border-slate-200/70 pt-2.5">
          <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-500">
            <span>Min: {rangeBounds.minKB} KB</span>
            <span className={titleTheme}>
              {status === "safe"
                ? `Safe (${rangeBounds.sizeKB} KB)`
                : status === "too_low"
                  ? `Too Low (${rangeBounds.sizeKB} KB)`
                  : `Too Large (${rangeBounds.sizeKB} KB)`}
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
