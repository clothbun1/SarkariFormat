import { useMemo, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import { Table2, ArrowUpRight, AlertTriangle } from "lucide-react";
import {
  EXAM_CATEGORIES,
  EXAM_PRESETS,
  SEO_TOOL_LANDINGS,
  categoryIdToSlug,
  categorySlugToId,
  matchesCategoryFilter,
} from "../data/examPresets";

const CATEGORY_BADGE_STYLES = {
  Central: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  Banking: "bg-slate-100 text-slate-800 ring-slate-200",
  "State PCS": "bg-indigo-50 text-indigo-800 ring-indigo-200",
  Police: "bg-slate-100 text-slate-800 ring-slate-300",
  Teaching: "bg-[#DCFCE7] text-emerald-900 ring-emerald-200",
  Defence: "bg-amber-50 text-amber-900 ring-amber-200",
  "Entrance / NTA": "bg-slate-100 text-slate-800 ring-slate-200",
  "Law & Judiciary": "bg-slate-100 text-slate-800 ring-slate-200",
  "CET & Forest": "bg-slate-100 text-slate-800 ring-slate-200",
};

export default function ExamReferenceTable({ selectedPresetId }) {
  const { categorySlug } = useParams();
  const categoryFilter = categorySlugToId(categorySlug) || "ALL";
  const [showAllRows, setShowAllRows] = useState(false);

  const rows = useMemo(() => {
    if (categoryFilter === "ALL") return EXAM_PRESETS;
    return EXAM_PRESETS.filter((p) =>
      matchesCategoryFilter(p.category, categoryFilter)
    );
  }, [categoryFilter]);

  const INITIAL_VISIBLE = 15;
  const isTruncated = categoryFilter === "ALL" && !showAllRows && rows.length > INITIAL_VISIBLE;
  const displayedRows = isTruncated ? rows.slice(0, INITIAL_VISIBLE) : rows;

  return (
    <section
      aria-labelledby="reference-table-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-indigo-600">
            <Table2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div>
            <h2
              id="reference-table-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              Official Exam Specifications Reference Table
            </h2>
            <p className="text-xs text-slate-600">
              Complete quick-reference chart across Central, State PCS, Police,
              Teaching &amp; Defence portals (showing {displayedRows.length} of{" "}
              {rows.length} entries)
            </p>
          </div>
        </div>

        <nav
          className="flex flex-wrap items-center gap-1.5"
          aria-label="Filter reference table by category"
        >
          <NavLink
            to="/"
            end
            aria-current={categoryFilter === "ALL" ? "page" : undefined}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              categoryFilter === "ALL"
                ? "border-indigo-200 bg-indigo-100/80 text-indigo-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-slate-900"
            }`}
          >
            All ({EXAM_PRESETS.length})
          </NavLink>
          {EXAM_CATEGORIES.map((cat) => (
            <NavLink
              key={cat.id}
              to={`/category/${categoryIdToSlug(cat.id)}/`}
              aria-current={categoryFilter === cat.id ? "page" : undefined}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === cat.id
                  ? "border-indigo-200 bg-indigo-100/80 text-indigo-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-slate-900"
              }`}
            >
              {cat.id}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-slate-600 uppercase">
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Exam</th>
              <th className="px-4 py-3">Document</th>
              <th className="px-4 py-3">Dimensions</th>
              <th className="px-4 py-3">DPI</th>
              <th className="px-4 py-3">Allowed Size</th>
              <th className="px-4 py-3">Auto Filename</th>
              <th className="px-4 py-3">Special Rules</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayedRows.map((preset) => {
              const isSelected = selectedPresetId === preset.id;
              const badgeStyle =
                CATEGORY_BADGE_STYLES[preset.category] ||
                "bg-slate-100 text-slate-700 ring-slate-200";
              return (
                <tr
                  key={preset.id}
                  className={
                    isSelected
                      ? "bg-indigo-50/70"
                      : "transition-colors hover:bg-indigo-50/40"
                  }
                >
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${badgeStyle}`}
                    >
                      {preset.category}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {preset.exam}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-indigo-700">
                    {preset.docType}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap text-slate-700">
                    {preset.widthPx}×{preset.heightPx} px
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap text-slate-600">
                    {preset.dpi}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap text-slate-700">
                    {preset.minKB}–{preset.maxKB} KB{" "}
                    <span className="text-slate-600">(~{preset.targetKB})</span>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                      {preset.autoFilename}
                    </code>
                  </td>
                  <td className="max-w-[240px] px-4 py-2.5 text-[11px] text-slate-600">
                    {preset.livePhotoWarning ? (
                      <span className="inline-flex items-start gap-1 text-amber-900">
                        <AlertTriangle
                          className="mt-0.5 h-3 w-3 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                        <span className="line-clamp-2">
                          {preset.livePhotoWarning}
                        </span>
                      </span>
                    ) : preset.autoEnableNameDate ? (
                      <span className="font-medium text-indigo-700">
                        Auto Name &amp; Date Strip
                      </span>
                    ) : preset.specialFeature ? (
                      <span className="font-medium text-indigo-700">
                        {preset.specialFeature}
                      </span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <Link
                      to={`/${preset.slug}/`}
                      aria-label={`Open ${preset.exam} ${preset.docType} tool`}
                      title={`Open ${preset.exam} ${preset.docType} tool`}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        isSelected
                          ? "border border-indigo-200 bg-indigo-50 text-indigo-700"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                      }`}
                    >
                      <span>{isSelected ? "Active" : "Open Tool"}</span>
                      <span className="sr-only">
                        {" "}for {preset.exam} {preset.docType}
                      </span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {categoryFilter === "ALL" && rows.length > INITIAL_VISIBLE && (
        <div className="flex justify-center border-t border-slate-200 bg-[#F8FAFC] px-4 py-3">
          <button
            type="button"
            onClick={() => setShowAllRows((prev) => !prev)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
          >
            {showAllRows
              ? "Show Top 15 Specs"
              : `Show All ${rows.length} Official Exam Specifications`}
          </button>
        </div>
      )}

      <details className="border-t border-slate-200 bg-white px-4 py-3 sm:px-5 print:hidden">
        <summary className="cursor-pointer text-xs font-semibold text-slate-700 hover:text-indigo-700">
          Complete Crawlable A–Z Index ({EXAM_PRESETS.length + SEO_TOOL_LANDINGS.length} Exam &amp; PDF Tool Links)
        </summary>
        <nav
          aria-label="Complete exam and PDF tool links"
          className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-3"
        >
          {SEO_TOOL_LANDINGS.map((tool) => (
            <Link
              key={tool.slug}
              to={`/${tool.slug}/`}
              className="truncate text-slate-700 hover:text-indigo-700 hover:underline"
            >
              {tool.exam} — {tool.docType}
            </Link>
          ))}
          {EXAM_PRESETS.map((preset) => (
            <Link
              key={preset.id}
              to={`/${preset.slug}/`}
              className="truncate text-slate-700 hover:text-indigo-700 hover:underline"
            >
              {preset.exam} — {preset.docType} ({preset.widthPx}×{preset.heightPx} px)
            </Link>
          ))}
        </nav>
      </details>
    </section>
  );
}
