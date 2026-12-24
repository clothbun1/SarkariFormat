import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Layers, ShieldCheck } from "lucide-react";
import {
  EXAM_CATEGORIES,
  EXAM_PRESETS,
  SEO_TOOL_LANDINGS,
  categoryIdToSlug,
} from "../data/examPresets";
import { applySectionSeo } from "../utils/seoHelper";

export default function AllExamsDirectoryPage() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: "All Exams Photo, Signature & PDF Directory | SarkariFormat",
      description:
        "Browse every Indian government exam formatting tool on SarkariFormat grouped by exam body: UPSC, SSC, BPSC, DSSSB, IBPS, RRB, NTA, GATE, and State PCS.",
      pathname: "/all-exams/",
      faqs: [],
    });
  }, []);

  const groupedByCategory = useMemo(() => {
    return EXAM_CATEGORIES.map((cat) => {
      const presets = EXAM_PRESETS.filter((p) => p.category === cat.id);
      const byExam = [];
      const seen = new Map();
      for (const preset of presets) {
        if (!seen.has(preset.exam)) {
          const group = { exam: preset.exam, items: [] };
          seen.set(preset.exam, group);
          byExam.push(group);
        }
        seen.get(preset.exam).items.push(preset);
      }
      return {
        ...cat,
        slug: categoryIdToSlug(cat.id),
        totalCount: presets.length,
        examGroups: byExam,
      };
    }).filter((c) => c.totalCount > 0);
  }, []);

  return (
    <div className="space-y-8">
      <header className="border-b border-slate-200 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
              <span>Complete A–Z Directory ({EXAM_PRESETS.length + SEO_TOOL_LANDINGS.length} Tools)</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              All Government Exam Formatting Tools
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Direct links to every photo resizer, signature background whitener, thumb impression formatter, and PDF compressor organized by exam body.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
          >
            ← Back to Home
          </Link>
        </div>

        {/* Category Jump Links */}
        <nav aria-label="Category hubs" className="mt-4 flex flex-wrap gap-2">
          {groupedByCategory.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}/`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
            >
              {cat.label} ({cat.totalCount})
            </Link>
          ))}
        </nav>
      </header>

      {/* PDF & Specialized Suites */}
      <section aria-labelledby="pdf-kits-directory" className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
          <h2 id="pdf-kits-directory" className="font-display text-lg font-bold text-slate-900">
            Dedicated Exam &amp; PDF Utilities
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SEO_TOOL_LANDINGS.map((tool) => (
            <Link
              key={tool.slug}
              to={`/${tool.slug}/`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-indigo-300"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                  {tool.exam} — {tool.docType}
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                  {tool.minKB}–{tool.maxKB} KB • {tool.format}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      {/* Grouped by Category & Exam Body */}
      <div className="space-y-8">
        {groupedByCategory.map((cat) => (
          <section
            key={cat.id}
            aria-labelledby={`cat-${cat.slug}`}
            className="space-y-4 border-t border-slate-200 pt-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id={`cat-${cat.slug}`} className="font-display text-lg font-bold text-slate-900">
                {cat.label}
              </h2>
              <Link
                to={`/category/${cat.slug}/`}
                className="text-xs font-semibold text-indigo-700 hover:underline"
              >
                Filter {cat.label} →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {cat.examGroups.map((group) => (
                <div
                  key={group.exam}
                  className="rounded-lg border border-slate-200 bg-white p-4"
                >
                  <h3 className="border-b border-slate-100 pb-2 font-display text-sm font-bold text-slate-900">
                    {group.exam}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5">
                    {group.items.map((preset) => (
                      <li key={preset.id}>
                        <Link
                          to={`/${preset.slug}/`}
                          className="flex items-center justify-between gap-2 rounded px-1.5 py-1 text-xs text-slate-700 transition-colors hover:bg-indigo-50/50 hover:text-indigo-700"
                        >
                          <span className="truncate font-medium">
                            {group.exam} {preset.docType}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-slate-600 tabular-nums">
                            {preset.widthPx}×{preset.heightPx}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
