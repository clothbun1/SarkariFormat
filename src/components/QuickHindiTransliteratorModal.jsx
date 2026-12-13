import { useEffect, useState } from "react";
import { Check, Copy, Languages, Trash2, X } from "lucide-react";
import {
  QUICK_HINDI_CHARS,
  transliterateText,
} from "../utils/hindiTransliterator";

export default function QuickHindiTransliteratorModal({ isOpen, onClose }) {
  const [romanText, setRomanText] = useState("");
  const [hindiText, setHindiText] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRomanChange = (val) => {
    setRomanText(val);
    setHindiText(transliterateText(val));
  };

  const handleCopy = async () => {
    const textToCopy = hindiText.trim();
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard API restricted
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-hindi-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-stone-200 bg-white p-5 shadow-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-[#FAF8F5] text-rose-600">
              <Languages className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div>
              <h2
                id="quick-hindi-modal-title"
                className="text-sm font-bold text-stone-900 sm:text-base"
              >
                Quick English → Hindi Transliterator
              </h2>
              <p className="text-[11px] text-stone-600">
                100% local Devanagari converter for Hindi signatures &amp; name
                stamps
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Hindi transliterator"
            className="rounded-lg p-1 text-stone-500 hover:bg-[#FAF8F5] hover:text-stone-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="global-roman-input"
              className="block text-xs font-bold text-stone-700"
            >
              Type in English (Phonetic)
            </label>
            <input
              id="global-roman-input"
              type="text"
              autoFocus
              value={romanText}
              onChange={(e) => handleRomanChange(e.target.value)}
              placeholder="e.g. rohan sharma, suresh yadav"
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="global-hindi-output"
              className="block text-xs font-bold text-stone-700"
            >
              Devanagari Hindi Output (Editable)
            </label>
            <input
              id="global-hindi-output"
              type="text"
              value={hindiText}
              onChange={(e) => setHindiText(e.target.value)}
              placeholder="रोहन शर्मा"
              style={{
                fontFamily:
                  "'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', 'Segoe UI', sans-serif",
              }}
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-base font-semibold text-stone-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-stone-600">
              Quick Devanagari Characters
            </span>
            <div className="mt-1.5 flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-lg border border-stone-200 bg-[#FAF8F5] p-2">
              {QUICK_HINDI_CHARS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setHindiText((prev) => prev + ch)}
                  className="h-7 min-w-7 rounded border border-stone-200 bg-white px-1.5 text-xs font-semibold text-stone-800 hover:border-rose-300"
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3">
            <button
              type="button"
              onClick={() => {
                setRomanText("");
                setHindiText("");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:border-rose-300 hover:text-stone-900"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              disabled={!hindiText.trim()}
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Hindi Text</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
