import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  FileCheck2,
  Minimize2,
  ClipboardCheck,
  SlidersHorizontal,
  Sparkles,
  Languages,
  Download,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export const NAV_TABS = [
  {
    id: "all-exams",
    to: "/",
    labelKey: "allTools",
    icon: LayoutGrid,
    iconColor: "text-rose-600",
    matchPaths: (pathname) =>
      pathname === "/" || pathname.startsWith("/category/"),
  },
  {
    id: "bpsc-tools",
    to: "/bpsc",
    labelKey: "bpscTools",
    icon: FileCheck2,
    iconColor: "text-rose-500",
    matchPaths: (pathname) =>
      pathname === "/bpsc" ||
      pathname === "/bpsc-kit" ||
      pathname === "/bpsc-dual-signature" ||
      pathname.startsWith("/bpsc-"),
  },
  {
    id: "pdf-problem-solver",
    to: "/pdf",
    labelKey: "pdfSolver",
    icon: Minimize2,
    iconColor: "text-pink-600",
    matchPaths: (pathname) =>
      pathname === "/pdf" ||
      pathname.startsWith("/pdf-tools") ||
      pathname === "/pdf-problem" ||
      (pathname.endsWith("-pdf-compressor") && !pathname.startsWith("/bpsc-")) ||
      pathname === "/aadhaar-pdf-unlocker",
  },
  {
    id: "exam-checklist",
    to: "/checklist",
    labelKey: "checklist",
    icon: ClipboardCheck,
    iconColor: "text-rose-600",
    matchPaths: (pathname) => pathname.startsWith("/checklist"),
  },
];

function InstallAppButton({ onClick, compact = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Install SarkariFormat offline app"
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 font-semibold text-white shadow-sm shadow-rose-200/50 transition-colors hover:bg-rose-700 ${
        compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs"
      }`}
    >
      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">Install App</span>
    </button>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const { lang, toggleLang, t } = useLanguage();
  const isCustomActive = pathname === "/custom-resizer";
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } finally {
      setDeferredPrompt(null);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-rose-100 bg-white/95 shadow-xs backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Dual-Tone Logo + 100% Client-Side Pill */}
        <div className="flex shrink-0 items-center justify-between gap-2.5">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 via-rose-600 to-pink-600 text-white shadow-md shadow-rose-200/60 transition-transform group-hover:scale-105">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 xl:text-xl">
                Sarkari<span className="text-rose-600">Format</span>
              </span>
              <span className="inline-flex shrink-0 items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                100% Client-Side
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 lg:hidden">
            {deferredPrompt && (
              <InstallAppButton onClick={handleInstallClick} compact />
            )}
            <button
              type="button"
              onClick={toggleLang}
              aria-label={
                lang === "en" ? "Switch language to Hindi" : "Switch language to English"
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.langToggle}</span>
            </button>

            <NavLink
              to="/custom-resizer"
              aria-current={isCustomActive ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                isCustomActive
                  ? "border-rose-200 bg-rose-100/80 font-semibold text-rose-800 shadow-2xs"
                  : "border-rose-200/80 bg-rose-50/40 font-medium text-slate-700 hover:border-rose-300 hover:bg-rose-100/60 hover:text-rose-800"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.customResizer}</span>
            </NavLink>
          </div>
        </div>

        {/* Center / Right: Primary Navigation Links + Custom Resizer + Bilingual Switcher */}
        <div className="flex min-w-0 items-center justify-between gap-2">
          <nav
            aria-label="Primary tools navigation"
            className="flex flex-1 items-center gap-1 overflow-x-auto pb-0.5 lg:overflow-visible lg:pb-0"
          >
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isMatched = tab.matchPaths(pathname);
              return (
                <NavLink
                  key={tab.id}
                  to={tab.to}
                  end={tab.to === "/"}
                  aria-current={isMatched ? "page" : undefined}
                  className={({ isActive }) => {
                    const active = isActive || isMatched;
                    return `inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs transition-all xl:px-3 xl:text-[13px] ${
                      active
                        ? "border border-rose-200 bg-rose-100/80 font-semibold text-rose-800 shadow-2xs"
                        : "border border-transparent font-medium text-slate-600 hover:bg-rose-50/70 hover:text-rose-800"
                    }`;
                  }}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${tab.iconColor}`}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">{t[tab.labelKey]}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {deferredPrompt && (
              <InstallAppButton onClick={handleInstallClick} />
            )}
            <NavLink
              to="/custom-resizer"
              aria-current={isCustomActive ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
                isCustomActive
                  ? "border-rose-200 bg-rose-100/80 font-semibold text-rose-800 shadow-2xs"
                  : "border-rose-200/80 bg-rose-50/40 font-semibold text-slate-700 hover:border-rose-300 hover:bg-rose-100/60 hover:text-rose-800"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{t.customResizer}</span>
            </NavLink>

            <button
              type="button"
              onClick={toggleLang}
              aria-label={
                lang === "en" ? "Switch language to Hindi" : "Switch language to English"
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.langToggle}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
