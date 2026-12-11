import { useMemo, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import {
  Search,
  X,
  SlidersHorizontal,
  ArrowRight,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  PenTool,
  Minimize2,
  LockOpen,
  ClipboardCheck,
  Award,
} from "lucide-react";
import {
  EXAM_PRESETS,
  CUSTOM_PRESET_ID,
  categoryIdToSlug,
  categorySlugToId,
  matchesCategoryFilter,
} from "../data/examPresets";

const FEATURED_POPULAR_PRESET_IDS = [
  "ssc-signature",
  "upsc-photo",
  "upsc-triple-sign",
  "ibps-sbi-photo",
  "ibps-sbi-signature",
  "rrb-photo",
  "rrb-signature",
  "bpsc-eng-sign",
  "dsssb-postcard-photo",
  "neet-ug-passport-photo",
  "jee-main-photo",
  "up-police-photo",
];

const FEATURED_PDF_BENTO_CARDS = [
  {
    slug: "bpsc-100kb-pdf-compressor",
    title: "100 KB PDF Sizer",
    summary: "Grayscale clean & shrink BPSC / State PCS certificates under 100 KB.",
    badges: ["Max 100 KB", "A4 PDF", "Grayscale"],
    icon: Minimize2,
    tileClass: "bg-emerald-500 text-white shadow-emerald-500/20",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  {
    slug: "aadhaar-pdf-unlocker",
    title: "e-Aadhaar PDF Unlocker",
    summary: "Remove password protection from e-Aadhaar & e-PAN locally.",
    badges: ["Zero Upload", "A4 PDF", "Instant"],
    icon: LockOpen,
    tileClass: "bg-emerald-500 text-white shadow-emerald-500/20",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
];

function getPresetTheme(preset) {
  const isSignature =
    preset.docType.toLowerCase().includes("signature") ||
    preset.docType.toLowerCase().includes("declaration");
  const isBihar =
    preset.exam.startsWith("BPSC") || preset.exam.startsWith("Bihar");
  const isUpscOrCentral =
    preset.exam.startsWith("UPSC") || preset.category === "Central";

  if (isBihar) {
    return {
      icon: isSignature ? PenTool : FileText,
      tileClass: "bg-rose-500 text-white shadow-rose-500/20",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (isSignature) {
    return {
      icon: PenTool,
      tileClass: "bg-indigo-600 text-white shadow-indigo-500/20",
      badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700",
    };
  }
  if (isUpscOrCentral) {
    return {
      icon: Award,
      tileClass: "bg-amber-500 text-white shadow-amber-500/20",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  return {
    icon: ImageIcon,
    tileClass: "bg-blue-600 text-white shadow-blue-500/20",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
  };
}

function getFriendlySummary(preset) {
  const isSignature = preset.docType.toLowerCase().includes("signature");
  if (preset.specialFeature === "upsssc-hindi-sign") {
    return `Dual English + Hindi signature strip (${preset.widthPx}×${preset.heightPx} px).`;
  }
  if (preset.specialFeature === "upsc-triple-sign") {
    return `Stack 3 vertical signatures cleanly (${preset.widthPx}×${preset.heightPx} px).`;
  }
  if (isSignature) {
    return `Whiten paper & fit ${preset.widthPx}×${preset.heightPx} px cleanly.`;
  }
  if (preset.autoEnableNameDate) {
    return `Add Name & Date strip + crop ${preset.widthPx}×${preset.heightPx} px.`;
  }
  return `Auto-crop & compress to ${preset.widthPx}×${preset.heightPx} px portrait.`;
}

export default function ExamSelector({
  selectedPreset = null,
  searchQuery: controlledSearchQuery,
  onSearchQueryChange,
}) {
  const { categorySlug } = useParams();
  const activeCategoryFilter = categorySlugToId(categorySlug) || "ALL";
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const [showAllTools, setShowAllTools] = useState(false);
  const searchQuery =
    controlledSearchQuery !== undefined
      ? controlledSearchQuery
      : internalSearchQuery;
  const setSearchQuery = onSearchQueryChange || setInternalSearchQuery;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPresets = useMemo(() => {
    return EXAM_PRESETS.filter((preset) => {
      if (!matchesCategoryFilter(preset.category, activeCategoryFilter)) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack =
        `${preset.exam} ${preset.docType} ${preset.category} ${preset.autoFilename} ${preset.id}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeCategoryFilter, normalizedQuery]);

  const isDefaultUnfiltered =
    activeCategoryFilter === "ALL" && !normalizedQuery;
  const visiblePresets = useMemo(() => {
    if (!isDefaultUnfiltered || showAllTools) {
      return filteredPresets;
    }
    const byId = new Map(filteredPresets.map((p) => [p.id, p]));
    const picked = FEATURED_POPULAR_PRESET_IDS.map((id) => byId.get(id)).filter(
      Boolean
    );
    if (picked.length < 12) {
      const pickedSet = new Set(picked.map((p) => p.id));
      for (const preset of filteredPresets) {
        if (!pickedSet.has(preset.id) && !preset.livePhotoOnly) {
          picked.push(preset);
          if (picked.length >= 12) break;
        }
      }
    }
    return picked;
  }, [filteredPresets, isDefaultUnfiltered, showAllTools]);

  const selectedPresetId = selectedPreset?.id || null;
  const isCustom = selectedPresetId === CUSTOM_PRESET_ID;

  return (
    <section
      aria-labelledby="exam-selector-heading"
      className="space-y-6"
    >
      {/* Category Filter Bar + Tool Directory Header */}
      <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="exam-selector-heading"
              className="font-display text-lg font-bold text-slate-900 sm:text-xl"
            >
              Choose Your Exam &amp; Document Tool
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Pick any official exam preset below to open its pre-locked cropper,
              background cleaner &amp; KB compressor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/checklist"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exam Checklist →</span>
            </Link>
            <NavLink
              to="/custom-resizer"
              className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                isCustom
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-400 hover:text-indigo-700"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Custom Size</span>
            </NavLink>
          </div>
        </div>

        {/* Inline Search (useful when scrolled down or on /category pages) + Category Pills */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-600"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter presets by exam, state, or document..."
              aria-label="Filter exam presets"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-600 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear filter search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-600 hover:bg-slate-200 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <nav
            className="flex flex-wrap items-center gap-1.5"
            aria-label="Filter by exam category"
          >
            {[
              { id: "ALL", label: `All (${EXAM_PRESETS.length})`, to: "/" },
              {
                id: "Central",
                label: "Central",
                to: `/category/${categoryIdToSlug("Central")}`,
              },
              {
                id: "Banking",
                label: "Banking",
                to: `/category/${categoryIdToSlug("Banking")}`,
              },
              {
                id: "State PCS",
                label: "State PCS / Delhi",
                to: `/category/${categoryIdToSlug("State PCS")}`,
              },
              {
                id: "Defence & Police",
                label: "Defence & Police",
                to: `/category/${categoryIdToSlug("Defence & Police")}`,
              },
              {
                id: "Police",
                label: "Police",
                to: `/category/${categoryIdToSlug("Police")}`,
              },
              {
                id: "Teaching",
                label: "Teaching",
                to: `/category/${categoryIdToSlug("Teaching")}`,
              },
              {
                id: "Defence",
                label: "Defence",
                to: `/category/${categoryIdToSlug("Defence")}`,
              },
              {
                id: "Entrance / NTA",
                label: "Entrance / NTA",
                to: `/category/${categoryIdToSlug("Entrance / NTA")}`,
              },
              {
                id: "Law & Judiciary",
                label: "Law & Judiciary",
                to: `/category/${categoryIdToSlug("Law & Judiciary")}`,
              },
              {
                id: "CET & Forest",
                label: "CET & Forest",
                to: `/category/${categoryIdToSlug("CET & Forest")}`,
              },
            ].map((pill) => {
              const active = activeCategoryFilter === pill.id;
              return (
                <NavLink
                  key={pill.id}
                  to={pill.to}
                  end={pill.id === "ALL"}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                  }`}
                >
                  {pill.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bento Tool Card Matrix */}
      {filteredPresets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs">
          <p className="font-display text-base font-bold text-slate-800">
            No matching exam presets for &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Try searching SSC, UPSC, BPSC, UP Police, CTET, STET, Agniveer, or
            use Custom Size.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/"
              onClick={() => setSearchQuery("")}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Reset filters
            </Link>
            <Link
              to="/custom-resizer"
              className="rounded-2xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Use Custom Size
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Show Featured PDF Compress Cards on Default View */}
          {activeCategoryFilter === "ALL" && !normalizedQuery && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Link
                to="/bpsc"
                aria-label="Open BPSC Signature Canvas Kit tool"
                className="group flex flex-col justify-between rounded-2xl border border-rose-200/80 bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500 text-white shadow-md shadow-rose-500/20">
                      <PenTool className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-slate-600 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-rose-500"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    BPSC Signature Canvas Kit
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Process English + Hindi signatures &amp; 100 KB certificate PDF together.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                    Dual Lang
                  </span>
                  <span className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                    5–20 KB
                  </span>
                  <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    White BG
                  </span>
                </div>
              </Link>

              {FEATURED_PDF_BENTO_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.slug}
                    to={`/${card.slug}`}
                    aria-label={`Open ${card.title} tool`}
                    className="group flex flex-col justify-between rounded-2xl border border-emerald-200/80 bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl shadow-md ${card.tileClass}`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <ArrowRight
                          className="h-4 w-4 text-slate-600 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-emerald-600"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600">
                        {card.summary}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {card.badges.map((b) => (
                        <span
                          key={b}
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${card.badgeClass}`}
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Curated 12 Popular Cards (or Full Bento Grid when expanded/filtered) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visiblePresets.map((preset) => {
              const selected = !isCustom && selectedPresetId === preset.id;
              const theme = getPresetTheme(preset);
              const Icon = theme.icon;
              const isSig = preset.docType.toLowerCase().includes("signature");

              return (
                <Link
                  key={preset.id}
                  to={`/${preset.slug}`}
                  aria-label={`Open ${preset.exam} ${preset.docType} tool (${preset.widthPx}×${preset.heightPx} px, ${preset.minKB}–${preset.maxKB} KB)`}
                  className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
                    selected
                      ? "border-indigo-500 ring-2 ring-indigo-500/20"
                      : "border-slate-200/70"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-md ${theme.tileClass}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      {selected ? (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0 text-indigo-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-slate-600 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-slate-900"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <h3 className="mt-4 font-display text-sm font-bold leading-snug text-slate-900">
                      {preset.exam}
                    </h3>
                    <p className="text-xs font-semibold text-indigo-600">
                      {preset.docType}
                    </p>
                    <p className="mt-1.5 line-clamp-1 text-xs text-slate-600">
                      {getFriendlySummary(preset)}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}
                    >
                      {preset.minKB}–{preset.maxKB} KB
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                      {preset.widthPx}×{preset.heightPx}
                    </span>
                    {preset.verifiedYear && (
                      <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        ✓ {preset.verifiedYear}
                      </span>
                    )}
                    {isSig && (
                      <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        White BG
                      </span>
                    )}
                    {preset.autoEnableNameDate && (
                      <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                        Name+Date
                      </span>
                    )}
                    {preset.livePhotoOnly ? (
                      <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Live Webcam Only
                      </span>
                    ) : (
                      preset.livePhotoWarning && (
                        <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          {preset.livePhotoWarning.toLowerCase().includes("live")
                            ? "Live Photo"
                            : "Portal Rule"}
                        </span>
                      )
                    )}
                  </div>
                </Link>
              );
            })}

            {/* Custom Size Bento Card (shown in expanded/filtered views) */}
            {(!isDefaultUnfiltered || showAllTools) && (
              <Link
                to="/custom-resizer"
                aria-label="Open Custom Size Resizer tool"
                className={`group flex flex-col justify-between rounded-2xl border border-dashed bg-slate-50/70 p-5 transition-all duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-xl ${
                  isCustom
                    ? "border-indigo-500 ring-2 ring-indigo-500/20"
                    : "border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white shadow-md">
                      <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-slate-600 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-slate-900"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 font-display text-sm font-bold text-slate-900">
                    Custom Size Resizer
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Enter custom px / cm / mm dimensions, DPI &amp; min/max KB.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Any Unit
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Custom KB
                  </span>
                </div>
              </Link>
            )}
          </div>

          {/* Curated Toggle Button on Unfiltered Homepage */}
          {isDefaultUnfiltered && filteredPresets.length > 12 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllTools((prev) => !prev)}
                aria-expanded={showAllTools}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-indigo-200 bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-indigo-50 hover:shadow-md"
              >
                <span>
                  {showAllTools
                    ? "Show Top 12 Popular Exam Tools"
                    : `Show All ${filteredPresets.length} Exam Tools`}
                </span>
                <ArrowRight
                  className={`h-4 w-4 transition-transform ${
                    showAllTools ? "-rotate-90" : "rotate-90"
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
