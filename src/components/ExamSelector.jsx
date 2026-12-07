import { useMemo, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import {
  Search,
  X,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  FileText,
  Calendar,
  Landmark,
  MapPin,
  Shield,
  GraduationCap,
  Award,
  BookOpen,
  Scale,
  Trees,
  ClipboardCheck,
} from "lucide-react";
import {
  EXAM_PRESETS,
  EXAM_CATEGORIES,
  CUSTOM_PRESET_ID,
  PRESET_HINTS,
  categoryIdToSlug,
  categorySlugToId,
  convertToPx,
} from "../data/examPresets";
import { ALL_EXAM_CHECKLISTS } from "../data/examChecklists";

const SPECIAL_FEATURE_LABELS = {
  "upsc-face-guide": "UPSC 75% Face Coverage Guide",
  "upsc-triple-sign": "UPSC Triple Signature Layout",
  "bpsc-dual-sign": "BPSC Dual Signature Kit Compatible",
  "upsssc-hindi-sign": "UPSSSC Dual Signature + Hindi Name Builder",
};

const CATEGORY_ICONS = {
  Central: Landmark,
  "State PCS": MapPin,
  Police: Shield,
  Teaching: GraduationCap,
  Defence: Award,
  "Entrance / NTA": BookOpen,
  "Law & Judiciary": Scale,
  "CET & Forest": Trees,
};

export default function ExamSelector({
  selectedPresetId,
  customConfig,
  onCustomConfigChange,
}) {
  const { categorySlug } = useParams();
  const activeCategoryFilter = categorySlugToId(categorySlug) || "ALL";
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPresets = useMemo(() => {
    return EXAM_PRESETS.filter((preset) => {
      if (
        activeCategoryFilter !== "ALL" &&
        preset.category !== activeCategoryFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = `${preset.exam} ${preset.docType} ${preset.category} ${preset.autoFilename} ${preset.id}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeCategoryFilter, normalizedQuery]);

  const groupedPresets = useMemo(() => {
    return EXAM_CATEGORIES.map((cat) => ({
      ...cat,
      items: filteredPresets.filter((item) => item.category === cat.id),
    })).filter((group) => group.items.length > 0);
  }, [filteredPresets]);

  const isCustom = selectedPresetId === CUSTOM_PRESET_ID;

  const activeSpec = useMemo(() => {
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
      EXAM_PRESETS[0]
    );
  }, [isCustom, selectedPresetId, customConfig]);

  const activeHint = PRESET_HINTS[activeSpec.id];

  const checklistMatch = useMemo(() => {
    return (
      ALL_EXAM_CHECKLISTS.find(
        (c) => c.exam === activeSpec.exam && c.category === activeSpec.category
      ) || ALL_EXAM_CHECKLISTS.find((c) => c.exam === activeSpec.exam)
    );
  }, [activeSpec.exam, activeSpec.category]);
  const checklistTo = checklistMatch ? `/checklist/${checklistMatch.id}` : "/checklist";

  const handleCustomField = (field, value) => {
    onCustomConfigChange({
      ...customConfig,
      [field]: value,
    });
  };

  return (
    <section
      aria-labelledby="exam-selector-heading"
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Header + Search */}
      <div className="border-b border-slate-200 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="exam-selector-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              1. Select Exam &amp; Document Preset
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Verified official dimensions, DPI, KB limits &amp; portal naming rules
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={checklistTo}
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-900 transition-colors hover:bg-blue-100"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exam Checklist →</span>
            </Link>
            <NavLink
              to="/custom-resizer"
              className={`inline-flex w-fit items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isCustom
                  ? "border-blue-900 bg-blue-900 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-700 hover:border-blue-900 hover:text-blue-900"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Custom Size</span>
            </NavLink>
          </div>
        </div>

        {/* Search Input + Category Filter Pills */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exam, state or doc (e.g. SSC, UPSC, BPSC, MPSC, Thumb)..."
              aria-label="Search exam presets"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:bg-white focus:ring-2 focus:ring-blue-900/15 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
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
              { id: "Central", label: "Central", to: `/category/${categoryIdToSlug("Central")}` },
              { id: "State PCS", label: "State PCS", to: `/category/${categoryIdToSlug("State PCS")}` },
              { id: "Police", label: "Police", to: `/category/${categoryIdToSlug("Police")}` },
              { id: "Teaching", label: "Teaching", to: `/category/${categoryIdToSlug("Teaching")}` },
              { id: "Defence", label: "Defence", to: `/category/${categoryIdToSlug("Defence")}` },
              { id: "Entrance / NTA", label: "Entrance / NTA", to: `/category/${categoryIdToSlug("Entrance / NTA")}` },
              { id: "Law & Judiciary", label: "Law & Judiciary", to: `/category/${categoryIdToSlug("Law & Judiciary")}` },
              { id: "CET & Forest", label: "CET & Forest", to: `/category/${categoryIdToSlug("CET & Forest")}` },
            ].map((pill) => {
              const active = activeCategoryFilter === pill.id;
              return (
                <NavLink
                  key={pill.id}
                  to={pill.to}
                  end={pill.id === "ALL"}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-blue-900 text-white"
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

      {/* Main Content: Grouped Preset List + Active Spec Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Grouped Exam Selector */}
        <div className="max-h-[420px] overflow-y-auto border-b border-slate-200 p-4 sm:p-5 lg:col-span-7 lg:border-r lg:border-b-0">
          {groupedPresets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No matching exam presets for &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try searching SSC, UPSC, BPSC, UP Police, CTET, STET, Agniveer,
                or AFCAT — or use Custom Size.
              </p>
              <div className="mt-3 flex gap-2">
                <Link
                  to="/"
                  onClick={() => setSearchQuery("")}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Reset filters
                </Link>
                <Link
                  to="/custom-resizer"
                  className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  Use Custom Size
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedPresets.map((group) => {
                const GroupIcon = CATEGORY_ICONS[group.id] || Landmark;
                return (
                  <div key={group.id}>
                    <div className="mb-2.5 flex items-center justify-between">
                      <h3 className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
                        <GroupIcon
                          className="h-3.5 w-3.5 text-blue-900"
                          aria-hidden="true"
                        />
                        <span>{group.label}</span>
                      </h3>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {group.items.length} presets
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {group.items.map((preset) => {
                        const selected =
                          !isCustom && selectedPresetId === preset.id;
                        return (
                          <Link
                            key={preset.id}
                            to={`/${preset.slug}`}
                            className={`flex flex-col items-start rounded-lg border p-3 text-left transition-all ${
                              selected
                                ? "border-blue-900 bg-blue-50/70 ring-2 ring-blue-900/15"
                                : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex w-full items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-slate-900">
                                  {preset.exam}
                                </div>
                                <div className="text-xs font-semibold text-blue-900">
                                  {preset.docType}
                                </div>
                              </div>
                              {selected && (
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-blue-900"
                                  aria-hidden="true"
                                />
                              )}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-700">
                                {preset.widthPx}×{preset.heightPx}px
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                                {preset.minKB}–{preset.maxKB} KB
                              </span>
                              {preset.livePhotoWarning && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">
                                  {preset.livePhotoWarning
                                    .toLowerCase()
                                    .includes("live")
                                    ? "Live Photo"
                                    : "Portal Rule"}
                                </span>
                              )}
                              {preset.autoEnableNameDate && (
                                <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-semibold text-indigo-800">
                                  Name+Date
                                </span>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Custom Size Quick Card */}
              <div className="border-t border-slate-100 pt-3">
                <Link
                  to="/custom-resizer"
                  className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition-all ${
                    isCustom
                      ? "border-blue-900 bg-blue-50/70 ring-2 ring-blue-900/15"
                      : "border-dashed border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <SlidersHorizontal
                      className="h-4 w-4 text-blue-900"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        Custom Size (px / cm / mm)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Enter custom dimensions, unit, DPI &amp; min/max KB
                      </div>
                    </div>
                  </div>
                  {isCustom && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-blue-900"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right: Active Spec Summary or Custom Size Form */}
        <div className="bg-slate-50/70 p-4 sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Active Target Spec
            </span>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-900">
              {activeSpec.category}
            </span>
          </div>

          <h3 className="mt-1.5 text-base font-bold text-slate-900">
            {activeSpec.exam} — {activeSpec.docType}
          </h3>

          {/* Custom Size Controls */}
          {isCustom && (
            <div className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-white p-3.5">
              <div className="grid grid-cols-3 gap-2">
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
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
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
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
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
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
                  >
                    <option value="px">px</option>
                    <option value="cm">cm</option>
                    <option value="mm">mm</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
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
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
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
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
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
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Spec Grid */}
          <dl className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <dt className="text-[11px] font-medium text-slate-500">
                Dimensions
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                {activeSpec.widthPx} × {activeSpec.heightPx} px
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <dt className="text-[11px] font-medium text-slate-500">
                Resolution
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                {activeSpec.dpi} DPI
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <dt className="text-[11px] font-medium text-slate-500">
                Allowed Size
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                {activeSpec.minKB}–{activeSpec.maxKB} KB
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <dt className="text-[11px] font-medium text-slate-500">
                Target Output
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-blue-900">
                ~{activeSpec.targetKB} KB
              </dd>
            </div>
          </dl>

          {/* Auto Filename & Feature Badges */}
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Auto Filename
              </span>
              <code className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-900">
                {activeSpec.autoFilename}
              </code>
            </div>

            {activeHint && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-900">
                {activeHint}
              </div>
            )}

            {activeSpec.autoEnableNameDate && (
              <div className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-900">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Name &amp; Date of Photo stamp will be auto-enabled for this exam.
                </span>
              </div>
            )}

            {activeSpec.specialFeature && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-900">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                  <span>
                    {SPECIAL_FEATURE_LABELS[activeSpec.specialFeature]}
                  </span>
                </span>
                {activeSpec.specialFeature === "bpsc-dual-sign" && (
                  <Link
                    to="/bpsc"
                    className="shrink-0 font-bold text-blue-900 underline hover:text-blue-700"
                  >
                    Open Kit →
                  </Link>
                )}
              </div>
            )}

            {activeSpec.livePhotoWarning && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed font-medium text-amber-950"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <span>{activeSpec.livePhotoWarning}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
