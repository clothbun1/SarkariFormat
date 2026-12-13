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
  "bpsc-photo",
  "bpsc-eng-sign",
  "ssc-photo",
  "ssc-signature",
  "upsc-photo",
  "upsc-triple-sign",
  "dsssb-postcard-photo",
  "dsssb-signature",
  "ibps-sbi-declaration",
  "ibps-sbi-left-thumb",
  "neet-ug-postcard-photo",
  "rrb-signature",
];

const FEATURED_PDF_BENTO_CARDS = [
  {
    slug: "bpsc-100kb-pdf-compressor",
    title: "100 KB PDF Sizer",
    summary: "Grayscale clean & shrink BPSC / State PCS certificates under 100 KB.",
    badges: ["Max 100 KB", "A4 PDF", "Grayscale"],
    icon: Minimize2,
    tileClass: "border border-[#F3E4E7] bg-[#FAF8F8] text-rose-600",
    badgeClass: "border-[#F3E4E7] bg-[#FAF8F8] text-zinc-700",
  },
  {
    slug: "aadhaar-pdf-unlocker",
    title: "e-Aadhaar PDF Unlocker",
    summary: "Remove password protection from e-Aadhaar & e-PAN locally.",
    badges: ["Zero Upload", "A4 PDF", "Instant"],
    icon: LockOpen,
    tileClass: "border border-[#F3E4E7] bg-[#FAF8F8] text-rose-600",
    badgeClass: "border-[#F3E4E7] bg-[#FAF8F8] text-zinc-700",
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
      tileClass: "bg-rose-600 text-white shadow-rose-200/60",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (isSignature) {
    return {
      icon: PenTool,
      tileClass: "bg-pink-600 text-white shadow-pink-200/60",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (isUpscOrCentral) {
    return {
      icon: Award,
      tileClass: "border border-[#F3E4E7] bg-[#FAF8F8] text-rose-600",
      badgeClass: "border-[#F3E4E7] bg-[#FAF8F8] text-zinc-700",
    };
  }
  return {
    icon: ImageIcon,
    tileClass: "border border-[#F3E4E7] bg-[#FAF8F8] text-rose-600",
    badgeClass: "border-[#F3E4E7] bg-[#FAF8F8] text-zinc-700",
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
  const [showAllPresets, setShowAllPresets] = useState(false);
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
    if (!isDefaultUnfiltered || showAllPresets) {
      return filteredPresets;
    }
    const byId = new Map(filteredPresets.map((p) => [p.id, p]));
    const picked = FEATURED_POPULAR_PRESET_IDS.map((id) => byId.get(id)).filter(
      Boolean
    );
    if (picked.length < 12) {
      const pickedSet = new Set(picked.map((p) => p.id));
      for (const preset of filteredPresets) {
        if (!pickedSet.has(preset.id)) {
          picked.push(preset);
          if (picked.length >= 12) break;
        }
      }
    }
    return picked;
  }, [filteredPresets, isDefaultUnfiltered, showAllPresets]);

  const selectedPresetId = selectedPreset?.id || null;
  const isCustom = selectedPresetId === CUSTOM_PRESET_ID;

  return (
    <section
      aria-labelledby="exam-selector-heading"
      className="space-y-6"
    >
      {/* Category Filter Bar + Tool Directory Header */}
      <div className="border-t border-[#F3E4E7] pt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="exam-selector-heading"
              className="font-display text-lg font-bold text-zinc-900 sm:text-xl"
            >
              Choose Your Exam &amp; Document Tool
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600 sm:text-sm">
              Pick any official exam preset below to open its pre-locked cropper,
              background cleaner &amp; KB compressor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/checklist"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F3E4E7] bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:border-rose-300 hover:text-zinc-900"
            >
              <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Exam Checklist →</span>
            </Link>
            <NavLink
              to="/custom-resizer"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                isCustom
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-[#F3E4E7] bg-white text-zinc-700 hover:border-rose-300 hover:text-zinc-900"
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
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-rose-400"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter presets by exam, state, or document..."
              aria-label="Filter exam presets"
              className="w-full rounded-lg border border-[#F3E4E7] bg-white py-2.5 pr-9 pl-10 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear filter search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-zinc-500 hover:bg-rose-50 hover:text-rose-700"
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
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-transparent bg-transparent text-zinc-600 hover:border-[#F3E4E7] hover:bg-white hover:text-zinc-900"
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
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#F3E4E7] bg-white px-6 py-12 text-center">
          <p className="font-display text-base font-bold text-zinc-800">
            No matching exam presets for &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="mt-1 text-xs text-zinc-600 sm:text-sm">
            Try searching SSC, UPSC, BPSC, UP Police, CTET, STET, Agniveer, or
            use Custom Size.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/"
              onClick={() => setSearchQuery("")}
              className="rounded-lg border border-[#F3E4E7] bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-zinc-900"
            >
              Reset filters
            </Link>
            <Link
              to="/custom-resizer"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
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
                className="group flex flex-col justify-between rounded-lg border border-[#F3E4E7] bg-white p-4 transition-colors hover:border-rose-300 hover:bg-[#FFFDFD]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F3E4E7] bg-[#FAF8F8] text-rose-600">
                      <PenTool className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-rose-600"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3.5 font-display text-base font-bold text-zinc-900">
                    BPSC Signature Canvas Kit
                  </h3>
                  <p className="mt-1 text-xs text-zinc-600">
                    Process English + Hindi signatures &amp; 100 KB certificate PDF together.
                  </p>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 font-mono tabular-nums text-[11px] font-medium text-zinc-700">
                    Dual Lang
                  </span>
                  <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 font-mono tabular-nums text-[11px] font-medium text-zinc-700">
                    5–20 KB
                  </span>
                  <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 text-[11px] font-medium text-zinc-700">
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
                    className="group flex flex-col justify-between rounded-lg border border-[#F3E4E7] bg-white p-4 transition-colors hover:border-rose-300 hover:bg-[#FFFDFD]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.tileClass}`}
                        >
                          <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                        </div>
                        <ArrowRight
                          className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-rose-600"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="mt-3.5 font-display text-base font-bold text-zinc-900">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-600">
                        {card.summary}
                      </p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {card.badges.map((b) => (
                        <span
                          key={b}
                          className={`rounded border px-2 py-0.5 font-mono tabular-nums text-[11px] font-medium ${card.badgeClass}`}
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
                  className={`group flex flex-col justify-between rounded-lg border bg-white p-4 transition-colors hover:border-rose-300 hover:bg-[#FFFDFD] ${
                    selected
                      ? "border-rose-500 ring-1 ring-rose-500/20"
                      : "border-[#F3E4E7]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${theme.tileClass}`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                      </div>
                      {selected ? (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0 text-rose-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-rose-600"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <h3 className="mt-3.5 font-display text-sm font-bold leading-snug text-zinc-900">
                      {preset.exam}
                    </h3>
                    <p className="text-xs font-semibold text-rose-600">
                      {preset.docType}
                    </p>
                    <p className="mt-1.5 line-clamp-1 text-xs text-zinc-600">
                      {getFriendlySummary(preset)}
                    </p>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded border px-2 py-0.5 font-mono tabular-nums text-[11px] font-medium ${theme.badgeClass}`}
                    >
                      {preset.minKB}–{preset.maxKB} KB
                    </span>
                    <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 font-mono tabular-nums text-[11px] font-medium text-zinc-700">
                      {preset.widthPx}×{preset.heightPx}
                    </span>
                    {preset.verifiedYear && (
                      <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                        <span>{preset.verifiedYear}</span>
                      </span>
                    )}
                    {isSig && (
                      <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                        White BG
                      </span>
                    )}
                    {preset.autoEnableNameDate && (
                      <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                        Name+Date
                      </span>
                    )}
                    {preset.livePhotoOnly ? (
                      <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Live Webcam Only
                      </span>
                    ) : (
                      preset.livePhotoWarning && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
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
            {(!isDefaultUnfiltered || showAllPresets) && (
              <Link
                to="/custom-resizer"
                aria-label="Open Custom Size Resizer tool"
                className={`group flex flex-col justify-between rounded-lg border border-dashed bg-white p-4 transition-colors hover:border-rose-300 hover:bg-[#FFFDFD] ${
                  isCustom
                    ? "border-rose-500 ring-1 ring-rose-500/20"
                    : "border-[#F3E4E7]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F3E4E7] bg-[#FAF8F8] text-rose-600">
                      <SlidersHorizontal className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-rose-600"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3.5 font-display text-sm font-bold text-zinc-900">
                    Custom Size Resizer
                  </h3>
                  <p className="mt-1 text-xs text-zinc-600">
                    Enter custom px / cm / mm dimensions, DPI &amp; min/max KB.
                  </p>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                    Any Unit
                  </span>
                  <span className="rounded border border-[#F3E4E7] bg-[#FAF8F8] px-2 py-0.5 text-[11px] font-medium text-zinc-700">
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
                onClick={() => setShowAllPresets((prev) => !prev)}
                aria-expanded={showAllPresets}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rose-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-700"
              >
                <span>
                  {showAllPresets
                    ? "Show Top 12 Popular Presets ↑"
                    : `Browse All ${filteredPresets.length} Presets ↓`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
