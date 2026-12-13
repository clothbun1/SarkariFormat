import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  ShieldCheck,
  Printer,
  RotateCcw,
  Search,
  Video,
  X,
} from "lucide-react";
import {
  EXAM_CATEGORIES,
  EXAM_PRESETS,
  matchesCategoryFilter,
} from "../data/examPresets";
import { ALL_EXAM_CHECKLISTS } from "../data/examChecklists";

function resolveToolActionPath(action) {
  if (!action) return "/";
  if (action.tab === "resizer" && action.presetId) {
    const preset = EXAM_PRESETS.find((p) => p.id === action.presetId);
    if (preset?.slug) return `/${preset.slug}`;
  }
  if (action.tab === "pdf-problem") {
    return `/pdf-tools/${action.pdfSubTool || "compress"}`;
  }
  if (action.tab === "bpsc-kit") {
    return "/bpsc";
  }
  return "/";
}

export const CHECKLIST_STORAGE_KEY = "sarkariformat_checklist_v1";
const LEGACY_CHECKLIST_STORAGE_KEY = "formready_checklist_v1";

function loadSavedChecklistState() {
  try {
    const raw =
      localStorage.getItem(CHECKLIST_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export default function AllExamsChecklistTab({
  selectedExamId,
  onSelectExamId,
}) {
  const { examId: paramExamId } = useParams();
  const navigate = useNavigate();
  const effectiveSelectedExamId = paramExamId || selectedExamId;
  const [checkedMap, setCheckedMap] = useState(loadSavedChecklistState);
  const [viewMode, setViewMode] = useState(() =>
    paramExamId ? "single" : "all"
  ); // "single" | "all"
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (paramExamId) {
      setViewMode("single");
    }
  }, [paramExamId]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedMap]);

  const filteredChecklists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_EXAM_CHECKLISTS.filter((entry) => {
      if (!matchesCategoryFilter(entry.category, categoryFilter)) {
        return false;
      }
      if (!q) return true;
      const haystack = `${entry.exam} ${entry.category} ${entry.items
        .map(
          (i) =>
            `${i.title} ${i.dimensions} ${i.kbRange} ${i.filename || ""} ${i.note || ""}`
        )
        .join(" ")}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [categoryFilter, searchQuery]);

  const totalFilteredToolCount = useMemo(
    () =>
      filteredChecklists.reduce(
        (sum, grp) =>
          sum +
          (typeof grp.presetCount === "number"
            ? grp.presetCount
            : grp.items.filter((i) => i.toolAction?.tab === "resizer").length),
        0
      ),
    [filteredChecklists]
  );

  const categoryCounts = useMemo(() => {
    const counts = Object.create(null);
    for (const preset of EXAM_PRESETS) {
      counts[preset.category] = (counts[preset.category] || 0) + 1;
    }
    counts["Defence & Police"] =
      (counts.Defence || 0) + (counts.Police || 0);
    return counts;
  }, []);

  // Ensure active single exam stays valid when filtering
  const activeChecklist = useMemo(() => {
    return (
      filteredChecklists.find((c) => c.id === effectiveSelectedExamId) ||
      filteredChecklists[0] ||
      ALL_EXAM_CHECKLISTS[0]
    );
  }, [filteredChecklists, effectiveSelectedExamId]);

  const handleSelectExamChange = (nextId) => {
    if (onSelectExamId) onSelectExamId(nextId);
    navigate(`/checklist/${nextId}`);
  };

  const visibleChecklists = useMemo(() => {
    if (viewMode === "all") return filteredChecklists;
    return activeChecklist ? [activeChecklist] : [];
  }, [viewMode, filteredChecklists, activeChecklist]);

  const stats = useMemo(() => {
    let total = 0;
    let completed = 0;
    for (const grp of visibleChecklists) {
      for (const item of grp.items) {
        total += 1;
        if (checkedMap[item.id]) completed += 1;
      }
    }
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percent };
  }, [visibleChecklists, checkedMap]);

  const toggleItem = (itemId) => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      if (next[itemId]) {
        delete next[itemId];
      } else {
        next[itemId] = true;
      }
      return next;
    });
  };

  const handleResetChecklist = () => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      for (const grp of visibleChecklists) {
        for (const item of grp.items) {
          delete next[item.id];
        }
      }
      return next;
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <section aria-labelledby="checklist-heading" className="space-y-4">
      {/* Header & Controls Card */}
      <div className="rounded-3xl border border-rose-100 bg-white p-4 shadow-xs sm:p-5 print:border-0 print:shadow-none">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm shadow-rose-200/50 print:hidden">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1
                id="checklist-heading"
                className="text-lg font-bold text-slate-900 sm:text-xl"
              >
                All Exams Document Checklist ({EXAM_PRESETS.length} Official Tools)
              </h1>
              <p className="text-xs text-slate-600 sm:text-sm">
                Tick off every photo, signature, thumb impression &amp; PDF certificate across all {EXAM_PRESETS.length} Document Tools in {ALL_EXAM_CHECKLISTS.length} Exams
              </p>
            </div>
          </div>

          <div
            role="status"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 print:hidden"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
            <span>Saved locally in your browser</span>
          </div>
        </div>

        {/* View Mode + Search + Exam Dropdown */}
        <div className="mt-4 space-y-3 border-t border-rose-100 pt-4 print:hidden">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            {/* Single Exam vs All Exams Summary Toggle */}
            <div
              role="group"
              aria-label="Checklist view mode"
              className="inline-flex w-fit rounded-xl border border-rose-200 bg-rose-50/40 p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("single")}
                aria-pressed={viewMode === "single"}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "single"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-rose-800"
                }`}
              >
                Single Exam Checklist
              </button>
              <button
                type="button"
                onClick={() => setViewMode("all")}
                aria-pressed={viewMode === "all"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "all"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-rose-800"
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  All {totalFilteredToolCount} Tools ({filteredChecklists.length}{" "}
                  {filteredChecklists.length === 1 ? "Exam" : "Exams"})
                </span>
              </button>
            </div>

            {/* Reset & Print Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetChecklist}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Checklist</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / Save Summary</span>
              </button>
            </div>
          </div>

          {/* Search Input + Exam Dropdown */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <div className="relative sm:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search exam (e.g. BPSC, UPSC, RPSC, NEET)..."
                aria-label="Search checklist exams"
                className="w-full rounded-xl border border-rose-200 bg-rose-50/40 py-2 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:outline-none sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear checklist search"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-rose-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {viewMode === "single" && (
              <div className="sm:col-span-7">
                <select
                  value={activeChecklist?.id || ""}
                  onChange={(e) => handleSelectExamChange(e.target.value)}
                  aria-label="Select exam checklist"
                  className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none sm:text-sm"
                >
                  {filteredChecklists.map((grp) => (
                    <option key={grp.id} value={grp.id}>
                      [{grp.category}] {grp.exam} ({grp.items.length} items)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Category Filter Pills */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter checklist by exam category"
          >
            <button
              type="button"
              onClick={() => setCategoryFilter("ALL")}
              className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === "ALL"
                  ? "border-rose-200 bg-rose-100/80 text-rose-800"
                  : "border-transparent bg-rose-50/50 text-slate-600 hover:bg-rose-100/60"
              }`}
            >
              All ({EXAM_PRESETS.length} Tools • {ALL_EXAM_CHECKLISTS.length} Exams)
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("Defence & Police")}
              className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === "Defence & Police"
                  ? "border-rose-200 bg-rose-100/80 text-rose-800"
                  : "border-transparent bg-rose-50/50 text-slate-600 hover:bg-rose-100/60"
              }`}
            >
              Police &amp; Defence ({categoryCounts["Defence & Police"] || 0})
            </button>
            {EXAM_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  categoryFilter === cat.id
                    ? "border-rose-200 bg-rose-100/80 text-rose-800"
                    : "border-transparent bg-rose-50/50 text-slate-600 hover:bg-rose-100/60"
                }`}
              >
                {cat.id} ({categoryCounts[cat.id] || 0})
              </button>
            ))}
          </div>
        </div>

        {/* Live Progress Bar & Counter */}
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-rose-950 sm:text-sm">
            <span>
              {viewMode === "single" && activeChecklist
                ? `${stats.completed} of ${stats.total} items ready for ${activeChecklist.exam}`
                : `${totalFilteredToolCount} Document Tools across ${visibleChecklists.length} ${visibleChecklists.length === 1 ? "Exam" : "Exams"} • ${stats.completed} of ${stats.total} checklist items ready`}
            </span>
            <span className="font-mono text-rose-700">{stats.percent}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-rose-200">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checklist Groups */}
      {visibleChecklists.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-rose-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">
            No exams match &ldquo;{searchQuery}&rdquo; in this category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setCategoryFilter("ALL");
            }}
            className="mt-3 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleChecklists.map((group) => {
            const groupDone = group.items.filter((i) => checkedMap[i.id]).length;
            return (
              <article
                key={group.id}
                className="rounded-2xl border border-rose-100 bg-white shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 bg-rose-50/40 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                      {group.category}
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                      {group.exam}
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                    {groupDone === group.items.length && (
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {groupDone}/{group.items.length} ready
                    </span>
                  </span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {group.items.map((item) => {
                    const isChecked = Boolean(checkedMap[item.id]);
                    return (
                      <li
                        key={item.id}
                        className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                          isChecked ? "bg-emerald-50/40" : "hover:bg-slate-50/70"
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <input
                            id={`chk-${item.id}`}
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleItem(item.id)}
                            className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                          />

                          <div className="min-w-0 space-y-1">
                            <label
                              htmlFor={`chk-${item.id}`}
                              className={`block cursor-pointer text-xs font-bold sm:text-sm ${
                                isChecked
                                  ? "text-emerald-900 line-through"
                                  : "text-slate-900"
                              }`}
                            >
                              {item.title}
                            </label>

                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold ${
                                  item.isLiveOnly
                                    ? "bg-amber-100 text-amber-900"
                                    : item.format === "PDF"
                                      ? "bg-pink-100 text-pink-900"
                                      : "bg-rose-100 text-rose-900"
                                }`}
                              >
                                {item.isLiveOnly && (
                                  <Video className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span>{item.format}</span>
                              </span>

                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-700">
                                {item.dimensions}
                              </span>

                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-900">
                                {item.kbRange}
                              </span>

                              {item.strictMinFloor && (
                                <span className="rounded bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-900 ring-1 ring-amber-200">
                                  Min {item.strictMinFloor} KB floor
                                </span>
                              )}

                              {item.filename && (
                                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                                  {item.filename}
                                </code>
                              )}
                            </div>

                            {item.note && (
                              <p className="text-[11px] leading-relaxed text-slate-600">
                                {item.note}
                              </p>
                            )}
                          </div>
                        </div>

                        {item.toolAction && (
                          <Link
                            to={resolveToolActionPath(item.toolAction)}
                            aria-label={`Open ${item.title} tool for ${group.exam}`}
                            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-600 hover:text-white print:hidden"
                          >
                            <span>{item.toolAction.label.replace(" →", "")}</span>
                            <span className="sr-only">
                              {" "}for {group.exam} {item.title}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
