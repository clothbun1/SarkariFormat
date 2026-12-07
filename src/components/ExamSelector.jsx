import { useMemo, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import {
  Search,
  X,
  SlidersHorizontal,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  FileText,
  Calendar,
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
  PRESET_HINTS,
  categoryIdToSlug,
  categorySlugToId,
  convertToPx,
  matchesCategoryFilter,
} from "../data/examPresets";
import { ALL_EXAM_CHECKLISTS } from "../data/examChecklists";

const SPECIAL_FEATURE_LABELS = {
  "upsc-face-guide": "UPSC 75% Face Coverage Guide",
  "upsc-triple-sign": "UPSC Triple Signature Layout",
  "bpsc-dual-sign": "BPSC Dual Signature Kit Compatible",
  "upsssc-hindi-sign": "UPSSSC Dual Signature + Hindi Name Builder",
};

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
  customConfig,
  onCustomConfigChange,
  searchQuery: controlledSearchQuery,
  onSearchQueryChange,
}) {
  const { categorySlug } = useParams();
  const activeCategoryFilter = categorySlugToId(categorySlug) || "ALL";
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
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

  const selectedPresetId = selectedPreset?.id || null;
  const isCustom = selectedPresetId === CUSTOM_PRESET_ID;

  const activeSpec = useMemo(() => {
    if (!selectedPresetId) return null;
    if (isCustom) {
      const widthPx = convertToPx(
        customConfig.width,
        customConfig.unit,
        customConfig.dpi
      );
      const heightPx = convertToPx(
        customConfig.height,
        customConfig.unit,
        customConfig.dpi
      );
      const minKB = Math.max(1, Number(customConfig.minKB) || 10);
      const maxKB = Math.max(minKB, Number(customConfig.maxKB) || 50);
      return {
        id: CUSTOM_PRESET_ID,
        category: "Custom",
        exam: "Custom Size",
        docType: "User Defined",
        widthPx,
        heightPx,
        dpi: Number(customConfig.dpi) || 200,
        minKB,
        maxKB,
        targetKB: Math.round((minKB + maxKB) / 2),
        livePhotoWarning: null,
        autoFilename: "custom-resized.jpg",
        autoEnableNameDate: false,
        specialFeature: null,
      };
    }
    return (
      EXAM_PRESETS.find((preset) => preset.id === selectedPresetId) ||
      selectedPreset
    );
  }, [isCustom, selectedPresetId, selectedPreset, customConfig]);

  const activeHint = activeSpec ? PRESET_HINTS[activeSpec.id] : null;

  const checklistMatch = useMemo(() => {
    if (!activeSpec) return null;
    return (
      ALL_EXAM_CHECKLISTS.find(
        (c) => c.exam === activeSpec.exam && c.category === activeSpec.category
      ) || ALL_EXAM_CHECKLISTS.find((c) => c.exam === activeSpec.exam)
    );
  }, [activeSpec]);
  const checklistTo = checklistMatch
    ? `/checklist/${checklistMatch.id}`
    : "/checklist";

  const handleCustomField = (field, value) => {
    onCustomConfigChange({
      ...customConfig,
      [field]: value,
    });
  };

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
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Pick any official exam preset below to open its pre-locked cropper,
              background cleaner &amp; KB compressor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={checklistTo}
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
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter presets by exam, state, or document..."
              aria-label="Filter exam presets"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear filter search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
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

        {/* Active Target Spec Summary Strip (only shown once a preset or Custom Size is active) */}
        {activeSpec && (
          <div className="mt-5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200">
                    Active Target: {activeSpec.category}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {activeSpec.exam} — {activeSpec.docType}
                  </span>
                </div>
                {activeHint && (
                  <p className="text-xs font-medium text-indigo-700">
                    {activeHint}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono font-bold text-slate-800">
                  {activeSpec.widthPx}×{activeSpec.heightPx} px
                </span>
                <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono font-semibold text-slate-700">
                  {activeSpec.dpi} DPI
                </span>
                <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono font-bold text-emerald-700">
                  {activeSpec.minKB}–{activeSpec.maxKB} KB (~{activeSpec.targetKB})
                </span>
                <code className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono font-semibold text-slate-900">
                  {activeSpec.autoFilename}
                </code>
              </div>
            </div>

            {isCustom && (
              <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-6">
                <div>
                  <label
                    htmlFor="custom-width"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Width
                  </label>
                  <input
                    id="custom-width"
                    type="number"
                    min="1"
                    step="any"
                    value={customConfig.width}
                    onChange={(e) => handleCustomField("width", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-height"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Height
                  </label>
                  <input
                    id="custom-height"
                    type="number"
                    min="1"
                    step="any"
                    value={customConfig.height}
                    onChange={(e) => handleCustomField("height", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-unit"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Unit
                  </label>
                  <select
                    id="custom-unit"
                    value={customConfig.unit}
                    onChange={(e) => handleCustomField("unit", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="px">px</option>
                    <option value="cm">cm</option>
                    <option value="mm">mm</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="custom-dpi"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    DPI
                  </label>
                  <input
                    id="custom-dpi"
                    type="number"
                    min="72"
                    max="600"
                    value={customConfig.dpi}
                    onChange={(e) => handleCustomField("dpi", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-min-kb"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Min KB
                  </label>
                  <input
                    id="custom-min-kb"
                    type="number"
                    min="1"
                    value={customConfig.minKB}
                    onChange={(e) => handleCustomField("minKB", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-max-kb"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Max KB
                  </label>
                  <input
                    id="custom-max-kb"
                    type="number"
                    min="2"
                    value={customConfig.maxKB}
                    onChange={(e) => handleCustomField("maxKB", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {(activeSpec.autoEnableNameDate ||
              activeSpec.specialFeature ||
              activeSpec.livePhotoWarning) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {activeSpec.autoEnableNameDate && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800">
                    <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Name &amp; Date strip auto-enabled</span>
                  </span>
                )}
                {activeSpec.specialFeature && (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{SPECIAL_FEATURE_LABELS[activeSpec.specialFeature]}</span>
                    {activeSpec.specialFeature === "bpsc-dual-sign" && (
                      <Link
                        to="/bpsc"
                        className="font-bold text-rose-600 underline hover:text-rose-700"
                      >
                        Open BPSC Kit →
                      </Link>
                    )}
                  </span>
                )}
                {activeSpec.livePhotoWarning && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{activeSpec.livePhotoWarning}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        )}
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
                className="group flex flex-col justify-between rounded-2xl border border-rose-200/80 bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500 text-white shadow-md shadow-rose-500/20">
                      <PenTool className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-rose-500"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    BPSC Signature Canvas Kit
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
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
                          className="h-4 w-4 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-emerald-600"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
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

          {/* Main 80-Preset Responsive Bento Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPresets.map((preset) => {
              const selected = !isCustom && selectedPresetId === preset.id;
              const theme = getPresetTheme(preset);
              const Icon = theme.icon;
              const isSig = preset.docType.toLowerCase().includes("signature");

              return (
                <Link
                  key={preset.id}
                  to={`/${preset.slug}`}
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
                          className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-slate-900"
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
                    <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">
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
                    {preset.livePhotoWarning && (
                      <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        {preset.livePhotoWarning.toLowerCase().includes("live")
                          ? "Live Photo"
                          : "Portal Rule"}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}

            {/* Custom Size Bento Card */}
            <Link
              to="/custom-resizer"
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
                    className="h-4 w-4 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-slate-900"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-sm font-bold text-slate-900">
                  Custom Size Resizer
                </h3>
                <p className="mt-1 text-xs text-slate-500">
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
          </div>
        </div>
      )}
    </section>
  );
}
