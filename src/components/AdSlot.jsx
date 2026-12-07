import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT_ID, ENABLE_ADSENSE } from "../config/monetization";

export default function AdSlot({ slotId = "default-banner" }) {
  const pushedRef = useRef(false);

  const isPlaceholder =
    !ADSENSE_CLIENT_ID || ADSENSE_CLIENT_ID.includes("XXXXXXXXXXXXXXXX");

  useEffect(() => {
    if (!ENABLE_ADSENSE || isPlaceholder || pushedRef.current) return;

    // Load AdSense script once when real publisher ID is configured
    const scriptId = "sarkariformat-adsense-script";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;
      document.head.appendChild(s);
    }

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense initialization errors when blocked
    }
  }, [isPlaceholder]);

  if (!ENABLE_ADSENSE) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={slotId}
      className="my-2 w-full"
    >
      <div className="mb-1 text-center text-[10px] font-semibold tracking-wider text-slate-600 uppercase">
        Advertisement
      </div>

      {isPlaceholder ? (
        <div className="flex min-h-[100px] w-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-100/70 px-4 text-center sm:min-h-[90px]">
          <span className="text-xs font-medium text-slate-600">
            AdSense Slot — 728×90 Responsive
          </span>
        </div>
      ) : (
        <div className="flex min-h-[100px] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white sm:min-h-[90px]">
          <ins
            className="adsbygoogle block w-full"
            style={{ display: "block" }}
            data-ad-client={ADSENSE_CLIENT_ID}
            data-ad-slot={slotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      )}
    </aside>
  );
}
