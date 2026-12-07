import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  Landmark,
  Award,
  Shield,
  BookOpen,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { findSeoLandingBySlug, resolveCanonicalSlug } from "../data/examPresets";

function resolveRouteCategory(pathname) {
  if (pathname === "/bpsc" || pathname === "/bpsc-kit") return "State PCS";
  const cleaned = String(pathname || "").replace(/^\/+|\/+$/g, "");
  if (!cleaned || cleaned.includes("/")) return null;
  const canonical = resolveCanonicalSlug(cleaned);
  const match = findSeoLandingBySlug(canonical);
  return match?.data?.category || null;
}

export const NAV_TABS = [
  {
    id: "all-exams",
    to: "/",
    label: "All Exams",
    icon: LayoutGrid,
    iconColor: "text-blue-600",
    matchPaths: (pathname) => pathname === "/",
  },
  {
    id: "state-pcs",
    to: "/category/state-pcs",
    label: "State PCS",
    icon: Landmark,
    iconColor: "text-rose-500",
    matchPaths: (pathname) =>
      pathname === "/category/state-pcs" ||
      resolveRouteCategory(pathname) === "State PCS",
  },
  {
    id: "central-ssc-upsc",
    to: "/category/central",
    label: "Central / SSC / UPSC",
    icon: Award,
    iconColor: "text-amber-600",
    matchPaths: (pathname) =>
      pathname === "/category/central" ||
      resolveRouteCategory(pathname) === "Central",
  },
  {
    id: "defence-police",
    to: "/category/defence-police",
    label: "Defence & Police",
    icon: Shield,
    iconColor: "text-emerald-600",
    matchPaths: (pathname) => {
      if (
        pathname === "/category/defence-police" ||
        pathname === "/category/defence" ||
        pathname === "/category/police"
      ) {
        return true;
      }
      const cat = resolveRouteCategory(pathname);
      return cat === "Defence" || cat === "Police";
    },
  },
  {
    id: "teaching",
    to: "/category/teaching",
    label: "Teaching",
    icon: BookOpen,
    iconColor: "text-indigo-600",
    matchPaths: (pathname) =>
      pathname === "/category/teaching" ||
      resolveRouteCategory(pathname) === "Teaching",
  },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const isCustomActive = pathname === "/custom-resizer";

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 shadow-xs backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Dual-Tone Logo + 100% Client-Side Pill */}
        <div className="flex shrink-0 items-center justify-between gap-2.5">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-emerald-500 text-white shadow-md shadow-indigo-500/20 transition-transform group-hover:scale-105">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 xl:text-xl">
                Sarkari<span className="text-indigo-600">Format</span>
              </span>
              <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                100% Client-Side
              </span>
            </div>
          </Link>

          <NavLink
            to="/custom-resizer"
            aria-current={isCustomActive ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors lg:hidden ${
              isCustomActive
                ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Custom Resizer</span>
          </NavLink>
        </div>

        {/* Center / Right: Streamlined Exam Navigation Links + Custom Resizer Utility Action */}
        <div className="flex min-w-0 items-center justify-between gap-3">
          <nav
            aria-label="Primary exam categories"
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

          <NavLink
            to="/custom-resizer"
            aria-current={isCustomActive ? "page" : undefined}
            className={`hidden shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors lg:inline-flex ${
              isCustomActive
                ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Custom Resizer</span>
          </NavLink>
        </div>
      </div>
    </header>
  );
}
