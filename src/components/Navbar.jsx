import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Sparkles,
  Languages,
  Download,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export const NAV_TABS = [
  {
    id: "all-exams",
    to: "/",
    labelKey: "allTools",
    matchPaths: (pathname) =>
      pathname === "/" || pathname.startsWith("/category/"),
  },
  {
    id: "pdf-problem-solver",
    to: "/pdf/",
    labelKey: "pdfSolver",
    matchPaths: (pathname) =>
      pathname === "/pdf" ||
      pathname.startsWith("/pdf-tools") ||
      pathname === "/pdf-problem" ||
      pathname.endsWith("-pdf-compressor") ||
      pathname === "/aadhaar-pdf-unlocker",
  },
  {
    id: "converter",
    to: "/converter/",
    labelKey: "converter",
    matchPaths: (pathname) => pathname.startsWith("/converter"),
  },
  {
    id: "exam-checklist",
    to: "/checklist/",
    labelKey: "checklist",
    matchPaths: (pathname) => pathname.startsWith("/checklist"),
  },
];

function InstallAppButton({ onClick, compact = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Install SarkariFormat offline app"
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#D97706] font-semibold text-white transition-colors hover:bg-[#B45309] ${
        compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs"
      }`}
    >
      <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span className="whitespace-nowrap">Install App</span>
    </button>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const cleanPathname =
    pathname === "/" ? "/" : pathname.replace(/\/+$/, "") || "/";
  const { lang, toggleLang, t } = useLanguage();
  const isCustomActive = cleanPathname === "/custom-resizer";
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
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-[#F8FAFC]/95 backdrop-blur-sm shadow-none print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Dual-Tone Logo + 100% Client-Side Pill */}
        <div className="flex shrink-0 items-center justify-between gap-2.5">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-4.5 w-4.5" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 xl:text-xl">
                Sarkari<span className="text-indigo-600">Format</span>
              </span>
              <span className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                100% Client-Side
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 lg:hidden">
            {deferredPrompt && (
              <InstallAppButton onClick={handleInstallClick} compact />
            )}
            <a
              href="https://quiz.sarkariformat.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
              <span>{t.liveQuiz}</span>
              <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={toggleLang}
              aria-label={
                lang === "en" ? "Switch language to Hindi" : "Switch language to English"
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>{t.langToggle}</span>
            </button>

            <NavLink
              to="/custom-resizer/"
              aria-current={isCustomActive ? "page" : undefined}
              className={`inline-flex shrink-0 items-center rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                isCustomActive
                  ? "border-indigo-200 bg-indigo-100/80 font-semibold text-indigo-800"
                  : "border-slate-200 bg-white font-medium text-slate-700 hover:border-indigo-300 hover:text-slate-900"
              }`}
            >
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
              const isMatched = tab.matchPaths(cleanPathname);
              return (
                <NavLink
                  key={tab.id}
                  to={tab.to}
                  end={tab.to === "/"}
                  aria-current={isMatched ? "page" : undefined}
                  className={({ isActive }) => {
                    const active = isActive || isMatched;
                    return `inline-flex shrink-0 items-center rounded-xl px-3 py-2 text-xs transition-all xl:px-3.5 xl:text-[13px] ${
                      active
                        ? "border border-indigo-200 bg-indigo-100/80 font-semibold text-indigo-800"
                        : "border border-transparent font-medium text-slate-600 hover:border-slate-200 hover:bg-white hover:text-slate-900"
                    }`;
                  }}
                >
                  <span className="whitespace-nowrap">{t[tab.labelKey]}</span>
                </NavLink>
              );
            })}
            <a
              href="https://quiz.sarkariformat.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-100 xl:px-3.5 xl:text-[13px]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A] animate-pulse" aria-hidden="true" />
              <span className="whitespace-nowrap">{t.liveQuiz}</span>
              <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </a>
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {deferredPrompt && (
              <InstallAppButton onClick={handleInstallClick} />
            )}
            <NavLink
              to="/custom-resizer/"
              aria-current={isCustomActive ? "page" : undefined}
              className={`inline-flex shrink-0 items-center rounded-xl border px-3 py-2 text-xs transition-colors ${
                isCustomActive
                  ? "border-indigo-200 bg-indigo-100/80 font-semibold text-indigo-800"
                  : "border-slate-200 bg-white font-semibold text-slate-700 hover:border-indigo-300 hover:text-slate-900"
              }`}
            >
              <span className="whitespace-nowrap">{t.customResizer}</span>
            </NavLink>

            <button
              type="button"
              onClick={toggleLang}
              aria-label={
                lang === "en" ? "Switch language to Hindi" : "Switch language to English"
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>{t.langToggle}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
