import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import {
  FileCheck2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import Navbar from "./components/Navbar";
import SponsorBanner from "./components/SponsorBanner";
import ExamSelector from "./components/ExamSelector";
import ExamWorkspace from "./components/ExamWorkspace";
import PhotoSignatureResizer from "./components/PhotoSignatureResizer";
import ExamReferenceTable from "./components/ExamReferenceTable";
import EmailSignupBar from "./components/EmailSignupBar";
import MockTestPromoSection from "./components/MockTestPromoSection";
import AdSlot from "./components/AdSlot";
import FaqSection, { HOMEPAGE_FAQS } from "./components/FaqSection";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { ALL_EXAM_CHECKLISTS } from "./data/examChecklists";
import {
  EXAM_PRESETS,
  EXAM_CATEGORIES,
  CUSTOM_PRESET_ID,
  categorySlugToId,
  convertToPx,
} from "./data/examPresets";
import { applyHomepageSeo, applySectionSeo } from "./utils/seoHelper";

const PdfProblemTab = lazy(() => import("./components/PdfProblemTab"));
const AllExamsChecklistTab = lazy(() =>
  import("./components/AllExamsChecklistTab")
);
const QuickHindiTransliteratorModal = lazy(() =>
  import("./components/QuickHindiTransliteratorModal")
);
const ExamLandingPage = lazy(() => import("./pages/ExamLandingPage"));

function TabLoadingFallback({ label = "Loading tool..." }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-rose-100 bg-white p-6 text-xs font-medium text-slate-500 shadow-xs">
      {label}
    </div>
  );
}

const PDF_TOOL_LABELS = {
  compress: "Compress PDF (100 KB / 300 KB / 400 KB)",
  "jpg-to-pdf": "JPG to PDF Converter (A4)",
  merge: "Merge Multiple PDFs",
  "pdf-to-jpg": "PDF to JPG Extractor",
  unlock: "Unlock e-Aadhaar / e-PAN PDF",
  split: "Split PDF Pages",
  organize: "Organize & Delete PDF Pages",
  rotate: "Rotate PDF Pages",
  crop: "Crop PDF Margins",
  "pdf-to-png": "PDF to PNG Converter",
};

const HERO_QUICK_TAGS = [
  { label: "All Exams", to: "/" },
  { label: "BPSC Special", to: "/bpsc" },
  { label: "DSSSB Delhi", to: "/dsssb" },
  { label: "SSC", to: "/ssc" },
  { label: "UPSC", to: "/upsc" },
  { label: "Defence & Police", to: "/category/defence-police" },
  { label: "All Exams Checklist", to: "/checklist" },
];

function HeroSection({ searchQuery, onSearchChange }) {
  const { t } = useLanguage();

  return (
    <section
      aria-labelledby="hero-headline"
      className="relative overflow-hidden rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-pink-50/40 to-white px-5 py-8 text-center shadow-xs sm:px-8 sm:py-12"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-rose-200/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 h-64 w-64 rounded-full bg-pink-200/45 blur-3xl"
      />

      <div className="relative mx-auto max-w-3xl space-y-4">
        <div
          role="status"
          className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 shadow-xs"
        >
          <ShieldCheck
            className="h-3.5 w-3.5 shrink-0 text-rose-600"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{t.heroTag}</span>
        </div>

        <h1
          id="hero-headline"
          className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl"
        >
          {t.heroTitle}
        </h1>

        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {t.heroSubtitle}
        </p>

        {/* Centered Search Input */}
        <div className="mx-auto mt-6 max-w-2xl">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-rose-400"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full rounded-2xl border border-rose-200 bg-white py-3.5 pr-10 pl-12 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/20 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Quick-Tag Pills */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {HERO_QUICK_TAGS.map((tag) => (
              <Link
                key={tag.label}
                to={tag.to}
                className="rounded-xl border border-rose-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-rose-800 transition-colors hover:border-rose-400 hover:bg-rose-100/80"
              >
                {tag.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ResizerRouteView({
  customConfig,
  onCustomConfigChange,
  onOpenHindiHelper,
  isCustomRoute = false,
}) {
  const { t } = useLanguage();
  const { categorySlug } = useParams();
  const [selectedPreset, setSelectedPreset] = useState(null);
  const [heroSearchQuery, setHeroSearchQuery] = useState("");
  const workspaceRef = useRef(null);
  const categoryId = categorySlug ? categorySlugToId(categorySlug) : null;
  const isInvalidCategory = Boolean(categorySlug && !categoryId);

  // Clear any in-page selection when browsing root or category directories cleanly
  useEffect(() => {
    if (!isCustomRoute) {
      setSelectedPreset(null);
    } else {
      setSelectedPreset({ id: CUSTOM_PRESET_ID });
      requestAnimationFrame(() => {
        workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [isCustomRoute, categorySlug]);

  const activeSpec = useMemo(() => {
    if (isCustomRoute || selectedPreset?.id === CUSTOM_PRESET_ID) {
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
      const cleanName = (customConfig.filename || "").trim() || "custom-resized.jpg";
      return {
        id: CUSTOM_PRESET_ID,
        category: "Custom",
        exam: "Custom Size",
        docType: `${customConfig.width}×${customConfig.height} ${customConfig.unit}`,
        widthPx,
        heightPx,
        dpi: Number(customConfig.dpi) || 200,
        minKB,
        maxKB,
        targetKB: Math.round((minKB + maxKB) / 2),
        livePhotoWarning: null,
        autoFilename: cleanName.toLowerCase().endsWith(".jpg") || cleanName.toLowerCase().endsWith(".jpeg")
          ? cleanName
          : `${cleanName}.jpg`,
        autoEnableNameDate: false,
        specialFeature: null,
      };
    }

    if (!selectedPreset) return null;
    return (
      EXAM_PRESETS.find((p) => p.id === selectedPreset.id) || selectedPreset
    );
  }, [isCustomRoute, selectedPreset, customConfig]);

  useEffect(() => {
    if (isInvalidCategory) {
      applySectionSeo({
        title: "Category Not Found | SarkariFormat",
        description:
          "Browse all Central, State PCS, Police, Teaching, Defence, and NTA exam presets on SarkariFormat.",
        pathname: `/category/${categorySlug}`,
      });
      return;
    }

    if (isCustomRoute) {
      applySectionSeo({
        title: "Custom Photo & Signature Resizer (px, cm, mm) | SarkariFormat",
        description:
          "Resize exam photos and signatures to any custom pixel, cm, or mm dimensions with exact DPI and KB targets locally in your browser.",
        pathname: "/custom-resizer",
        faqs: HOMEPAGE_FAQS,
      });
      return;
    }

    if (categoryId) {
      const catMeta = EXAM_CATEGORIES.find((c) => c.id === categoryId);
      const label = catMeta?.label || categoryId;
      applySectionSeo({
        title: `${label} Exam Photo & Signature Resizer | SarkariFormat`,
        description: `Resize ${label} exam photographs, signatures, and thumb impressions to official pixel, DPI, and KB rules. 100% private in-browser.`,
        pathname: `/category/${categorySlug}`,
        faqs: HOMEPAGE_FAQS,
      });
      return;
    }

    applyHomepageSeo(HOMEPAGE_FAQS);
  }, [isInvalidCategory, isCustomRoute, categoryId, categorySlug]);

  if (isInvalidCategory) {
    return (
      <Suspense fallback={<TabLoadingFallback label="Loading page..." />}>
        <ExamLandingPage onOpenHindiHelper={onOpenHindiHelper} />
      </Suspense>
    );
  }

  if (isCustomRoute && activeSpec) {
    return (
      <>
        <div ref={workspaceRef} className="scroll-mt-24 space-y-4">
          <div className="rounded-3xl border border-rose-100 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded-full border border-rose-200 bg-rose-50 px-3 py-0.5 text-[11px] font-bold text-rose-700">
                  Custom Utility • 100% Client-Side
                </span>
                <h1 className="mt-2 font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  Custom Photo &amp; Signature Resizer (px, cm, mm)
                </h1>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-2xl border border-rose-200 bg-rose-50/60 px-3.5 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100"
              >
                <span>← Change Exam</span>
              </Link>
            </div>
          </div>

          <PhotoSignatureResizer
            activeSpec={activeSpec}
            onOpenHindiHelper={onOpenHindiHelper}
            customConfig={customConfig}
            onCustomConfigChange={onCustomConfigChange}
          />
        </div>

        <div className="space-y-6 print:hidden">
          <AdSlot slotId="below-workspace" />
          <EmailSignupBar />
          <MockTestPromoSection />
          <ExamReferenceTable selectedPresetId={null} />
          <AdSlot slotId="between-table-and-faq" />
          <FaqSection />
        </div>
      </>
    );
  }

  return (
    <>
      {!activeSpec && (
        <>
          {/* Section 1 (Top): Hero Banner & Global Search */}
          <HeroSection
            searchQuery={heroSearchQuery}
            onSearchChange={setHeroSearchQuery}
          />

          {/* Section 2 (Middle): Exam Directory / Bento Grid */}
          <ExamSelector
            selectedPreset={null}
            searchQuery={heroSearchQuery}
            onSearchQueryChange={setHeroSearchQuery}
          />
        </>
      )}

      {/* Section 3 (Bottom / Dynamic): Focused Workspace or Neutral Prompt */}
      <div ref={workspaceRef} className="scroll-mt-24">
        {activeSpec ? (
          <PhotoSignatureResizer
            activeSpec={activeSpec}
            onOpenHindiHelper={onOpenHindiHelper}
            customConfig={customConfig}
            onCustomConfigChange={onCustomConfigChange}
            onChangeExam={() => setSelectedPreset(null)}
          />
        ) : (
          <section
            aria-label="Formatting workspace placeholder"
            className="rounded-3xl border-2 border-dashed border-rose-200 bg-white px-6 py-10 text-center shadow-2xs sm:py-12"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
              {t.cropFormatHeading}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              {t.selectExamPrompt}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                to="/custom-resizer"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-2 text-xs font-semibold text-rose-800 transition-colors hover:border-rose-300 hover:bg-rose-100"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Use Custom Size</span>
              </Link>
              <Link
                to="/bpsc"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-rose-200/50 transition-colors hover:bg-rose-700"
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open BPSC Dual Sign + 100 KB Kit</span>
              </Link>
            </div>
          </section>
        )}
      </div>

      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
        <MockTestPromoSection />
        <ExamReferenceTable selectedPresetId={activeSpec?.id || null} />
        <AdSlot slotId="between-table-and-faq" />
        <FaqSection />
      </div>
    </>
  );
}

function BpscRouteView({ onOpenHindiHelper }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: "BPSC Exam Document Workspace — Photo, Dual Signatures & 100 KB PDF | SarkariFormat",
      description:
        "Resize BPSC Photograph (250x250 px), English and Hindi signatures (300x180 px, 5-20 KB), and compress certificates under 100 KB A4 PDF for bpsconline.bihar.gov.in.",
      pathname: pathname || "/bpsc",
      imagePath: "/og/bpsc-dual-signature.png",
      faqs: HOMEPAGE_FAQS,
    });
  }, [pathname]);

  return (
    <>
      <div className="space-y-4">
        <div className="rounded-3xl border border-rose-100 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-full bg-rose-50 px-3 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200">
                  State PCS • Official BPSC Workspace
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>Verified 2026/2027 Rules</span>
                </span>
              </div>
              <h1 className="mt-2 font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                BPSC Photo, Dual Signature &amp; 100 KB PDF Suite
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Format your BPSC English &amp; Hindi Signatures and under-100 KB certificate PDFs cleanly inside one browser workspace.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex w-fit shrink-0 items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              <span>← Change Exam</span>
            </Link>
          </div>
        </div>

        <ExamWorkspace
          exam="BPSC (Bihar)"
          category="State PCS"
          activePresetId="bpsc-photo"
          initialMode="bpsc-kit"
          inPlace
          onOpenHindiHelper={onOpenHindiHelper}
        />
      </div>

      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
        <MockTestPromoSection />
        <FaqSection />
      </div>
    </>
  );
}

function PdfToolsRouteView() {
  const { subTool } = useParams();
  const { pathname } = useLocation();
  const toolName = PDF_TOOL_LABELS[subTool] || "PDF Problem Solver (10 Client-Side Tools)";

  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: `${toolName} | SarkariFormat`,
      description:
        "Compress PDFs to 100 KB / 300 KB / 400 KB, unlock e-Aadhaar PDFs, convert JPG to A4 PDF, merge, split, rotate, and crop locally in your browser.",
      pathname: pathname || "/pdf-tools",
      imagePath: "/og/bpsc-100kb-pdf-compressor.png",
      faqs: HOMEPAGE_FAQS,
    });
  }, [toolName, pathname]);

  return (
    <>
      <Suspense fallback={<TabLoadingFallback label="Loading PDF tools..." />}>
        <PdfProblemTab />
      </Suspense>
      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
        <MockTestPromoSection />
        <FaqSection />
      </div>
    </>
  );
}

function ChecklistRouteView({ selectedChecklistExamId, onSelectChecklistExamId }) {
  const { examId } = useParams();
  const { pathname } = useLocation();

  useEffect(() => {
    if (examId) {
      onSelectChecklistExamId(examId);
    }
  }, [examId, onSelectChecklistExamId]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const match = ALL_EXAM_CHECKLISTS.find(
      (c) => c.id === (examId || selectedChecklistExamId)
    );
    const title = match
      ? `${match.exam} Document Checklist & Upload Rules | SarkariFormat`
      : "All Exams Document & Photo Checklist | SarkariFormat";
    applySectionSeo({
      title,
      description:
        "Interactive document, photograph, signature, thumb impression, and certificate PDF checklist across Indian Central and State government exams.",
      pathname: pathname || "/checklist",
      faqs: HOMEPAGE_FAQS,
    });
  }, [examId, selectedChecklistExamId, pathname]);

  return (
    <>
      <Suspense fallback={<TabLoadingFallback label="Loading exam checklist..." />}>
        <AllExamsChecklistTab
          selectedExamId={examId || selectedChecklistExamId}
          onSelectExamId={onSelectChecklistExamId}
        />
      </Suspense>
      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
        <MockTestPromoSection />
        <FaqSection />
      </div>
    </>
  );
}

function LandingRouteWrapper({ onOpenHindiHelper }) {
  return (
    <>
      <Suspense fallback={<TabLoadingFallback label="Loading exam tool..." />}>
        <ExamLandingPage onOpenHindiHelper={onOpenHindiHelper} />
      </Suspense>
      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
        <MockTestPromoSection />
      </div>
    </>
  );
}

export default function App() {
  const [selectedChecklistExamId, setSelectedChecklistExamId] = useState(
    ALL_EXAM_CHECKLISTS[0]?.id || ""
  );
  const [hindiModalOpen, setHindiModalOpen] = useState(false);
  const [customConfig, setCustomConfig] = useState({
    width: 350,
    height: 450,
    unit: "px",
    dpi: 200,
    minKB: 20,
    maxKB: 50,
    filename: "custom-resized.jpg",
  });

  return (
    <LanguageProvider>
      <div className="min-h-screen bg-gradient-to-b from-rose-50 via-pink-50/40 to-[#FFF1F2] text-slate-900">
      <Navbar />
      <div className="print:hidden">
        <SponsorBanner />
      </div>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <Routes>
          <Route
            path="/"
            element={
              <ResizerRouteView
                customConfig={customConfig}
                onCustomConfigChange={setCustomConfig}
                onOpenHindiHelper={() => setHindiModalOpen(true)}
              />
            }
          />
          <Route
            path="/category/:categorySlug"
            element={
              <ResizerRouteView
                customConfig={customConfig}
                onCustomConfigChange={setCustomConfig}
                onOpenHindiHelper={() => setHindiModalOpen(true)}
              />
            }
          />
          <Route
            path="/custom-resizer"
            element={
              <ResizerRouteView
                customConfig={customConfig}
                onCustomConfigChange={setCustomConfig}
                onOpenHindiHelper={() => setHindiModalOpen(true)}
                isCustomRoute
              />
            }
          />
          <Route
            path="/bpsc"
            element={
              <BpscRouteView onOpenHindiHelper={() => setHindiModalOpen(true)} />
            }
          />
          <Route
            path="/bpsc-kit"
            element={
              <BpscRouteView onOpenHindiHelper={() => setHindiModalOpen(true)} />
            }
          />
          <Route path="/pdf" element={<PdfToolsRouteView />} />
          <Route path="/pdf-tools" element={<PdfToolsRouteView />} />
          <Route path="/pdf-tools/:subTool" element={<PdfToolsRouteView />} />
          <Route path="/pdf-problem" element={<PdfToolsRouteView />} />
          <Route
            path="/checklist"
            element={
              <ChecklistRouteView
                selectedChecklistExamId={selectedChecklistExamId}
                onSelectChecklistExamId={setSelectedChecklistExamId}
              />
            }
          />
          <Route
            path="/checklist/:examId"
            element={
              <ChecklistRouteView
                selectedChecklistExamId={selectedChecklistExamId}
                onSelectChecklistExamId={setSelectedChecklistExamId}
              />
            }
          />
          <Route
            path="/neet-postcard-photo-resizer"
            element={<Navigate to="/nta-neet-postcard-photo-resizer" replace />}
          />
          <Route
            path="/tools/:slug"
            element={
              <LandingRouteWrapper
                onOpenHindiHelper={() => setHindiModalOpen(true)}
              />
            }
          />
          <Route
            path="/:slug"
            element={
              <LandingRouteWrapper
                onOpenHindiHelper={() => setHindiModalOpen(true)}
              />
            }
          />
          <Route
            path="*"
            element={
              <LandingRouteWrapper
                onOpenHindiHelper={() => setHindiModalOpen(true)}
              />
            }
          />
        </Routes>
      </main>

      {/* 3-Column Trust & Reassurance Footer */}
      <footer className="mt-10 border-t border-rose-100 bg-white print:hidden">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {/* Col 1: Security & Privacy Statement */}
            <div className="space-y-3">
              <Link to="/" className="inline-flex items-center gap-2">
                <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                  Sarkari<span className="text-rose-600">Format</span>
                </span>
                <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  100% Client-Side
                </span>
              </Link>
              <p className="text-xs leading-relaxed text-slate-600">
                All image cropping, background whitening, and PDF compression
                runs locally inside your browser via HTML5 Canvas and
                WebAssembly. Zero files are ever uploaded to remote servers.
              </p>
              <p className="text-xs font-medium text-slate-600">
                &copy; SarkariFormat — Fast, Private Document Tools for Indian
                Exam Forms
              </p>
            </div>

            {/* Col 2: Quick Links to Popular Commissions */}
            <div>
              <h3 className="font-display text-xs font-bold tracking-wider text-slate-900 uppercase">
                Popular Commissions &amp; Tools
              </h3>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <li>
                  <Link
                    to="/bpsc"
                    className="font-medium text-slate-600 hover:text-rose-600"
                  >
                    BPSC Dual Sign &amp; 100 KB PDF
                  </Link>
                </li>
                <li>
                  <Link
                    to="/ssc-signature-resizer"
                    className="font-medium text-slate-600 hover:text-rose-600"
                  >
                    SSC CGL / CHSL Resizer
                  </Link>
                </li>
                <li>
                  <Link
                    to="/upsc-photo-resizer"
                    className="font-medium text-slate-600 hover:text-rose-600"
                  >
                    UPSC CSE / OTR Photo
                  </Link>
                </li>
                <li>
                  <Link
                    to="/rrb-photo-resizer"
                    className="font-medium text-slate-600 hover:text-rose-600"
                  >
                    Railway RRB NTPC / ALP
                  </Link>
                </li>
                <li>
                  <Link
                    to="/category/state-pcs"
                    className="font-medium text-slate-600 hover:text-rose-600"
                  >
                    State PCS (UPPSC / RPSC / MPPSC)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/checklist"
                    className="font-medium text-slate-600 hover:text-rose-600"
                  >
                    All Exams Checklist
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Privacy, Legal & Open Source */}
            <div className="space-y-2.5">
              <h3 className="font-display text-xs font-bold tracking-wider text-slate-900 uppercase">
                Privacy &amp; Open Source
              </h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <ShieldCheck
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-slate-800">Privacy Policy:</strong>{" "}
                    Zero file retention, zero analytics tracking on documents.
                  </span>
                </li>
                <li>
                  <strong className="text-slate-800">Legal Notice:</strong>{" "}
                  Independent formatting utility referencing public official
                  exam notification dimensions.
                </li>
                <li>
                  <strong className="text-slate-800">Open Source Stack:</strong>{" "}
                  Built with React, pdf.js (Mozilla), pdf-lib, and Tailwind CSS.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

      {hindiModalOpen && (
        <Suspense fallback={null}>
          <QuickHindiTransliteratorModal
            isOpen={hindiModalOpen}
            onClose={() => setHindiModalOpen(false)}
          />
        </Suspense>
      )}
      </div>
    </LanguageProvider>
  );
}
