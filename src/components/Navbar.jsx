import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  FileCheck2,
  Image as ImageIcon,
  PenTool,
  Minimize2,
  ClipboardCheck,
  Languages,
  Sparkles,
} from "lucide-react";

export const NAV_TABS = [
  {
    id: "all-tools",
    to: "/",
    label: "All Tools",
    icon: LayoutGrid,
    iconColor: "text-blue-600",
    matchPaths: (pathname) =>
      pathname === "/" ||
      pathname.startsWith("/category/") ||
      pathname === "/custom-resizer",
  },
  {
    id: "bpsc-tools",
    to: "/bpsc",
    label: "BPSC Tools",
    icon: FileCheck2,
    iconColor: "text-rose-500",
    matchPaths: (pathname) =>
      pathname === "/bpsc" ||
      pathname === "/bpsc-kit" ||
      pathname === "/bpsc-dual-signature" ||
      pathname === "/bpsc-100kb-pdf-compressor",
  },
  {
    id: "photo-resizer",
    to: "/ssc-photo-resizer",
    label: "Photo Resizer",
    icon: ImageIcon,
    iconColor: "text-blue-600",
    matchPaths: (pathname) => pathname === "/ssc-photo-resizer",
  },
  {
    id: "signature-whitener",
    to: "/ssc-signature-resizer",
    label: "Signature Whitener",
    icon: PenTool,
    iconColor: "text-indigo-600",
    matchPaths: (pathname) => pathname === "/ssc-signature-resizer",
  },
  {
    id: "pdf-compress",
    to: "/pdf-tools/compress",
    label: "PDF Compress",
    icon: Minimize2,
    iconColor: "text-emerald-600",
    matchPaths: (pathname) =>
      pathname.startsWith("/pdf-tools") || pathname === "/pdf-problem",
  },
  {
    id: "checklist",
    to: "/checklist",
    label: "Checklist",
    icon: ClipboardCheck,
    iconColor: "text-amber-600",
    matchPaths: (pathname) => pathname.startsWith("/checklist"),
  },
];

export default function Navbar({ onOpenHindiHelper }) {
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 shadow-xs backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Dual-Tone Logo + Free & Private Pill */}
        <div className="flex shrink-0 items-center justify-between gap-2.5">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-emerald-500 text-white shadow-md shadow-indigo-500/20 transition-transform group-hover:scale-105">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 xl:text-xl">
                Sarkari<span className="text-indigo-600">Format</span>
              </span>
              <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Free &amp; Private
              </span>
            </div>
          </Link>

          {onOpenHindiHelper && (
            <button
              type="button"
              onClick={onOpenHindiHelper}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 lg:hidden"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>अ/A Hindi</span>
            </button>
          )}
        </div>

        {/* Center / Right: Smallpdf-style Pill NavLinks + Hindi Helper */}
        <div className="flex min-w-0 items-center justify-between gap-2">
          <nav
            aria-label="SarkariFormat tools"
            className="flex flex-1 items-center gap-1 overflow-x-auto pb-0.5 sm:gap-1 lg:overflow-visible lg:pb-0"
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
                        ? "bg-slate-100 font-semibold text-slate-900 shadow-2xs"
                        : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`;
                  }}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${tab.iconColor}`}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {onOpenHindiHelper && (
            <button
              type="button"
              onClick={onOpenHindiHelper}
              className="hidden shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 lg:inline-flex"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>अ/A Hindi</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
