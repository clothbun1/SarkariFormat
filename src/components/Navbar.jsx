import {
  ShieldCheck,
  Image as ImageIcon,
  FileCheck2,
  FileText,
  ClipboardCheck,
  Languages,
  Lock,
} from "lucide-react";

export const NAV_TABS = [
  {
    id: "resizer",
    label: "Photo & Signature Resizer",
    shortLabel: "Photo & Sign",
    icon: ImageIcon,
  },
  {
    id: "bpsc-kit",
    label: "BPSC Kit (Dual Sign + 100KB PDF)",
    shortLabel: "BPSC Kit",
    icon: FileCheck2,
  },
  {
    id: "pdf-problem",
    label: "PDF Problem",
    shortLabel: "PDF Problem",
    icon: FileText,
  },
  {
    id: "checklist",
    label: "All Exams Checklist",
    shortLabel: "Checklist",
    icon: ClipboardCheck,
  },
];

export default function Navbar({
  activeTab,
  onTabChange,
  onOpenHindiHelper,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Top Row: Brand + Green Trust Badge */}
        <div className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-900 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  SarkariFormat
                </span>
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-900 ring-1 ring-blue-200">
                  Latest Specs
                </span>
              </div>
              <p className="text-xs text-slate-500">
                100% Client-Side Official Exam Document Formatter
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenHindiHelper && (
              <button
                type="button"
                onClick={onOpenHindiHelper}
                className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-900 transition-colors hover:bg-blue-100"
              >
                <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>अ/A Hindi</span>
              </button>
            )}
            <div
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
              role="status"
            >
              <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>100% Private — Processed locally in your browser</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="SarkariFormat tools"
          className="grid grid-cols-2 gap-1.5 pb-3 sm:-mb-px sm:flex sm:gap-2 sm:overflow-x-auto sm:pb-0"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`group inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold transition-colors sm:shrink-0 sm:justify-start sm:gap-2 sm:rounded-none sm:border-0 sm:border-b-2 sm:px-4 sm:py-2.5 sm:text-sm ${
                  isActive
                    ? "border-blue-900 bg-blue-50 text-blue-900 sm:bg-transparent"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900 sm:border-transparent sm:bg-transparent"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${
                    isActive
                      ? "text-blue-900"
                      : "text-slate-400 group-hover:text-slate-600"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate sm:hidden">{tab.shortLabel}</span>
                <span className="hidden whitespace-nowrap sm:inline">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
