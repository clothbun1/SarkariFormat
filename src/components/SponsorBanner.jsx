import { useState } from "react";
import { X } from "lucide-react";
import { ENABLE_SPONSOR_BANNER, SPONSOR } from "../config/monetization";

const SESSION_KEY = "sarkariformat_sponsor_dismissed";

export default function SponsorBanner() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === "true";
    } catch {
      return false;
    }
  });

  if (!ENABLE_SPONSOR_BANNER || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(SESSION_KEY, "true");
    } catch {
      // Ignore storage restriction errors
    }
  };

  return (
    <div
      role="region"
      aria-label="Partner notice"
      className="border-b border-stone-200 bg-white text-stone-800"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="shrink-0 rounded border border-stone-200 bg-[#FAF8F5] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-stone-700 uppercase">
            {SPONSOR.badge}
          </span>
          <span className="font-medium leading-snug text-stone-700">
            {SPONSOR.text}
          </span>
          <a
            href={SPONSOR.url}
            target={SPONSOR.url && SPONSOR.url !== "#" ? "_blank" : undefined}
            rel={
              SPONSOR.url && SPONSOR.url !== "#"
                ? "noopener noreferrer sponsored"
                : undefined
            }
            className="shrink-0 font-bold text-rose-700 underline decoration-rose-300 underline-offset-2 hover:text-rose-800"
          >
            {SPONSOR.cta}
          </a>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss partner banner"
          className="shrink-0 rounded p-1 text-stone-600 transition-colors hover:bg-rose-50 hover:text-stone-900"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
