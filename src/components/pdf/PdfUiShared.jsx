import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

/**
 * Shared clickable output options strip used across PDF Problem Solver sub-tools.
 */
export function ExamPresetStrip({
  presets,
  selectedId,
  onSelect,
  customKB,
  onCustomKBChange,
  customMinKB,
  onCustomMinKBChange,
  showMinMaxCustom = false,
  title = "Output Size & Quality",
  subtitle = "Optional target file size or resolution",
}) {
  return (
    <div className="border-b border-slate-200 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-wider text-slate-600 uppercase">
          {title}
        </span>
        <span className="text-[11px] text-slate-500">
          {subtitle}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {presets.map((preset) => {
          const active = selectedId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset)}
              aria-pressed={active}
              className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                active
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300"
              }`}
            >
              <span className="text-xs font-bold">{preset.label}</span>
              <span
                className={`font-mono tabular-nums text-[11px] ${
                  active ? "text-indigo-600" : "text-slate-500"
                }`}
              >
                {preset.specSummary}
              </span>
            </button>
          );
        })}
      </div>

      {selectedId === "custom" && (
        <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-slate-200 pt-3">
          {showMinMaxCustom && (
            <div>
              <label
                htmlFor="pdf-custom-min-kb"
                className="block text-[11px] font-semibold text-slate-600"
              >
                Min KB
              </label>
              <input
                id="pdf-custom-min-kb"
                type="number"
                min="5"
                max="5000"
                value={customMinKB}
                onChange={(e) => onCustomMinKBChange(Number(e.target.value) || 10)}
                className="mt-1 w-28 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono tabular-nums text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          )}
          <div>
            <label
              htmlFor="pdf-custom-max-kb"
              className="block text-[11px] font-semibold text-slate-600"
            >
              {showMinMaxCustom ? "Max KB" : "Target Max KB"}
            </label>
            <input
              id="pdf-custom-max-kb"
              type="number"
              min="15"
              max="10000"
              value={customKB}
              onChange={(e) => onCustomKBChange(Number(e.target.value) || 50)}
              className="mt-1 w-32 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono tabular-nums text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Shared non-blocking progress indicator for multi-page PDF operations.
 */
export function PdfProgressBar({ progress }) {
  if (!progress) return null;
  const pct = Math.max(0, Math.min(100, progress.percent || 0));

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5"
    >
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600" aria-hidden="true" />
          <span>{progress.message || "Processing PDF locally..."}</span>
        </span>
        <span className="font-mono tabular-nums">{pct}%</span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Shared status badge for PDF size validation.
 */
export function PdfResultBadge({ hitTarget, sizeKB, limitText }) {
  if (hitTarget) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#16A34A]/35 bg-[#DCFCE7] px-3 py-1 font-mono tabular-nums text-xs font-bold text-emerald-800">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" strokeWidth={1.5} aria-hidden="true" />
        <span>
          Ready to upload — {sizeKB} KB ({limitText})
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 font-mono tabular-nums text-xs font-bold text-amber-900">
      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span>
        Too large — {sizeKB} KB ({limitText})
      </span>
    </span>
  );
}
