import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Interactive draggable before/after split comparison slider for Signature & Thumb outputs.
 * Left of hairline: Whitened (#FFFFFF) processed output; Right of hairline: Original scan.
 */
export default function BeforeAfterSplitPreview({
  whitenedUrl,
  originalUrl,
  alt = "Processed preview",
  heightClass = "h-56",
  onFullOriginalChange = null,
}) {
  const containerRef = useRef(null);
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [showFullOriginal, setShowFullOriginal] = useState(false);

  const updatePercentFromClientX = useCallback((clientX) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(0, Math.min(100, pct)));
  }, []);

  useEffect(() => {
    if (!isDragging) return undefined;

    const handleMouseMove = (e) => {
      updatePercentFromClientX(e.clientX);
    };
    const handleTouchMove = (e) => {
      if (e.touches?.[0]) {
        updatePercentFromClientX(e.touches[0].clientX);
      }
    };
    const stopDragging = () => setIsDragging(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", stopDragging);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", stopDragging);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", stopDragging);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", stopDragging);
    };
  }, [isDragging, updatePercentFromClientX]);

  const handleToggleFullOriginal = () => {
    const next = !showFullOriginal;
    setShowFullOriginal(next);
    if (!next) setSplitPercent(50);
    if (onFullOriginalChange) onFullOriginalChange(next);
  };

  const canCompare = Boolean(whitenedUrl && originalUrl);

  if (!canCompare) {
    return (
      <div
        className={`flex ${heightClass} w-full items-center justify-center rounded-lg border border-slate-200 bg-white p-3`}
      >
        {whitenedUrl ? (
          <img
            src={whitenedUrl}
            alt={alt}
            className="max-h-full max-w-full rounded border border-slate-200 bg-white object-contain"
          />
        ) : (
          <span className="text-xs text-slate-600">Rendering preview...</span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        onMouseDown={(e) => {
          if (showFullOriginal) return;
          setIsDragging(true);
          updatePercentFromClientX(e.clientX);
        }}
        className={`relative ${heightClass} w-full select-none overflow-hidden rounded-lg border border-slate-200 bg-white`}
      >
        {showFullOriginal ? (
          <div className="flex h-full w-full items-center justify-center p-2">
            <img
              src={originalUrl}
              alt={`Original unwhitened ${alt}`}
              draggable={false}
              className="max-h-full max-w-full object-contain"
            />
          </div>
        ) : (
          <>
            {/* Base layer (Right side visible): Original unwhitened image */}
            <div className="absolute inset-0 flex items-center justify-center p-2">
              <img
                src={originalUrl}
                alt={`Original ${alt}`}
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            {/* Top clipped layer (Left side visible): Whitened #FFFFFF output */}
            <div
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              className="absolute inset-0 flex items-center justify-center bg-white p-2"
            >
              <img
                src={whitenedUrl}
                alt={`Whitened ${alt}`}
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            {/* Draggable 1.5px Vertical Rose Hairline & 28x28 Grip Handle */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Drag to compare whitened and original background"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(splitPercent)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setSplitPercent((p) => Math.max(0, p - 5));
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setSplitPercent((p) => Math.min(100, p + 5));
                }
              }}
              onTouchStart={(e) => {
                e.stopPropagation();
                setIsDragging(true);
                if (e.touches?.[0]) {
                  updatePercentFromClientX(e.touches[0].clientX);
                }
              }}
              style={{ left: `${splitPercent}%`, touchAction: "none" }}
              className="absolute top-0 bottom-0 z-10 w-[1.5px] -translate-x-1/2 cursor-ew-resize bg-indigo-600 focus:outline-none"
            >
              <div className="absolute top-1/2 left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-indigo-500 bg-white text-indigo-600 shadow-xs">
                <ChevronLeft className="h-3 w-3 -mr-0.5" strokeWidth={2} aria-hidden="true" />
                <ChevronRight className="h-3 w-3 -ml-0.5" strokeWidth={2} aria-hidden="true" />
              </div>
            </div>

            {/* Subtle Corner Labels */}
            <span className="pointer-events-none absolute top-2 left-2 z-10 rounded border border-slate-200 bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700">
              Whitened
            </span>
            <span className="pointer-events-none absolute top-2 right-2 z-10 rounded border border-slate-200 bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700">
              Original
            </span>
          </>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleToggleFullOriginal}
          className="cursor-pointer text-[11px] font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-indigo-700"
        >
          {showFullOriginal ? "Back to Split Compare" : "Toggle Full Original"}
        </button>
      </div>
    </div>
  );
}
