import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import {
  ChevronDown,
  FileCheck2,
  HelpCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import Navbar from "./components/Navbar";
import BackToTop from "./components/BackToTop";
import CopyButton from "./components/CopyButton";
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
import { buildExamFaqs } from "./utils/examSeoContent";

const PdfProblemTab = lazy(() => import("./components/PdfProblemTab"));
const ConverterTab = lazy(() => import("./components/ConverterTab"));
const AllExamsChecklistTab = lazy(() =>
  import("./components/AllExamsChecklistTab")
);
const QuickHindiTransliteratorModal = lazy(() =>
  import("./components/QuickHindiTransliteratorModal")
);
const ExamLandingPage = lazy(() => import("./pages/ExamLandingPage"));
const AllExamsDirectoryPage = lazy(() => import("./pages/AllExamsDirectoryPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));

function TabLoadingFallback({ label = "Loading tool..." }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-xs font-medium text-slate-600">
      {label}
    </div>
  );
}

const PDF_TOOL_LABELS = {
  merge: "Merge Multiple PDFs",
  compress: "Compress PDF (100 KB / 300 KB / 400 KB)",
  "edit-text": "Edit Text in PDF Online",
  split: "Split PDF Pages",
  summarize: "Summarize PDF Online",
  sign: "Sign PDF Digitally",
  watermark: "Watermark PDF Pages",
  "pdf-converter": "PDF Converter (Image, Word, Excel & PowerPoint)",
  "pdf-to-excel": "PDF to Excel (.xlsx / .csv) Converter",
  "pdf-to-pptx": "PDF to PowerPoint (.pptx) Converter",
  "jpg-to-pdf": "JPG to PDF Converter (A4)",
  "pdf-to-jpg": "PDF to JPG Extractor",
  "pdf-to-png": "PDF to PNG Converter",
  "delete-pages": "Delete PDF Pages",
  "extract-pages": "Extract PDF Pages",
  organize: "Organize & Reorder PDF Pages",
  rotate: "Rotate PDF Pages",
  crop: "Crop PDF Margins",
  unlock: "Unlock e-Aadhaar / e-PAN PDF",
  protect: "Protect PDF with Password",
};

const HERO_QUICK_TAGS = [
  { label: "All Exams", to: "/" },
  { label: "PDF Problem Solver", to: "/pdf/" },
  { label: "File Converter", to: "/converter/" },
  { label: "DSSSB Postcard Photo", to: "/dsssb-postcard-photo-resizer/" },
  { label: "SSC Signature", to: "/ssc-signature-resizer/" },
  { label: "UPSC Photo", to: "/upsc-photo-resizer/" },
  { label: "India Post GDS", to: "/india-post-gds-photo-resizer/" },
  { label: "All Exams Checklist", to: "/checklist/" },
  { label: "Live Quiz ↗", href: "https://quiz.sarkariformat.com/", external: true },
];

function HeroSection({ searchQuery, onSearchChange }) {
  const { t } = useLanguage();

  return (
    <section
      aria-labelledby="hero-headline"
      className="py-6 text-center sm:py-10"
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <div
          role="status"
          className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700"
        >
          <ShieldCheck
            className="h-3.5 w-3.5 shrink-0 text-indigo-600"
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
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-indigo-400"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-white py-3.5 pr-10 pl-12 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Quick-Tag Pills */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {HERO_QUICK_TAGS.map((tag) =>
              tag.external ? (
                <a
                  key={tag.label}
                  href={tag.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-100"
                >
                  {tag.label}
                </a>
              ) : (
                <Link
                  key={tag.label}
                  to={tag.to}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700"
                >
                  {tag.label}
                </Link>
              )
            )}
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
  const { pathname } = useLocation();
  const [selectedPresetState, setSelectedPresetState] = useState(null);
  const [heroSearchQuery, setHeroSearchQuery] = useState("");
  const workspaceRef = useRef(null);
  const categoryId = categorySlug ? categorySlugToId(categorySlug) : null;
  const isInvalidCategory = Boolean(categorySlug && !categoryId);

  const selectedPreset = useMemo(() => {
    if (isCustomRoute) {
      return { id: CUSTOM_PRESET_ID };
    }
    if (selectedPresetState?.pathname === pathname) {
      return selectedPresetState.preset;
    }
    return null;
  }, [isCustomRoute, selectedPresetState, pathname]);

  useEffect(() => {
    if (isCustomRoute) {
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
        customFilename: cleanName,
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
          <div className="border-b border-slate-200 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded-full border border-slate-200 bg-white px-3 py-0.5 text-[11px] font-semibold text-slate-700">
                  Custom Dimension Utility
                </span>
                <h1 className="mt-2 font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  Custom Photo &amp; Signature Resizer (px, cm, mm)
                </h1>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Verified for 2026–27 Guidelines • Updated Dec 2026
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton
                  label="Copy Link"
                  text="https://sarkariformat.com/custom-resizer/"
                />
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
                >
                  <span>← Change Exam</span>
                </Link>
              </div>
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
            onChangeExam={() => setSelectedPresetState(null)}
          />
        ) : (
          <section
            aria-label="Formatting workspace placeholder"
            className="border-t border-slate-200 py-10 text-center sm:py-12"
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600">
              <Sparkles className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
              {t.cropFormatHeading}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              {t.selectExamPrompt}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                to="/custom-resizer/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Use Custom Size</span>
              </Link>
              <Link
                to="/converter/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open File Converter</span>
              </Link>
              <a
                href="https://quiz.sarkariformat.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B45309]"
              >
                <span>Play Live Quiz →</span>
              </a>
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

const BPSC_ROUTE_FAQS = buildExamFaqs({
  exam: "BPSC (Bihar)",
  docType: "Photograph & Dual Signatures",
  widthPx: 300,
  heightPx: 180,
  dpi: 200,
  minKB: 5,
  maxKB: 20,
  targetKB: 14,
});

function BpscRouteView({ onOpenHindiHelper }) {
  const { pathname } = useLocation();
  const { t } = useLanguage();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: "BPSC Exam Document Workspace — Photo, Dual Signatures & 100 KB PDF | SarkariFormat",
      description:
        "Resize BPSC Photograph (250x250 px), English and Hindi signatures (300x180 px, 5-20 KB), and compress certificates under 100 KB A4 PDF for bpsconline.bihar.gov.in.",
      pathname: pathname || "/bpsc",
      imagePath: "/og/bpsc-dual-signature.png",
      faqs: BPSC_ROUTE_FAQS,
    });
  }, [pathname]);

  return (
    <>
      <div className="space-y-4">
        <div className="border-b border-slate-200 pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-full border border-slate-200 bg-white px-3 py-0.5 text-[11px] font-semibold text-slate-700">
                  State PCS • Official BPSC Workspace
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/35 bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>Verified 2026/2027 Rules</span>
                </span>
              </div>
              <h1 className="mt-2 font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                BPSC Photo, Signatures &amp; 100 KB PDF Suite
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Format your BPSC Photograph, English &amp; Hindi Signatures, and under-100 KB certificate PDFs cleanly inside one browser workspace.
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Verified for 2026–27 Guidelines • Updated Dec 2026
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex w-fit shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-slate-900"
            >
              <span>← Change Exam</span>
            </Link>
          </div>
        </div>

        <ExamWorkspace
          exam="BPSC (Bihar)"
          category="State PCS"
          activePresetId="bpsc-photo"
          initialMode="preset"
          inPlace
          onOpenHindiHelper={onOpenHindiHelper}
        />
      </div>

      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
        <MockTestPromoSection />
        <section
          aria-labelledby="bpsc-faq-heading"
          className="border-t border-slate-200 pt-8 print:hidden"
        >
          <div className="flex items-center gap-2 pb-4">
            <HelpCircle className="h-4 w-4 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
            <h2
              id="bpsc-faq-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              BPSC (Bihar) — {t.faqsTitle}
            </h2>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {BPSC_ROUTE_FAQS.map((item) => (
              <details key={item.q} className="group p-4 sm:p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold text-slate-900 sm:text-sm">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function PdfToolsRouteView() {
  const { subTool } = useParams();
  const { pathname } = useLocation();
  const toolName = PDF_TOOL_LABELS[subTool] || "PDF Problem Solver (20 Client-Side Tools)";

  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: `${toolName} | SarkariFormat`,
      description:
        "Merge, compress, edit text, summarize, sign, watermark, convert Image, Word, Excel, and PowerPoint to PDF, split, delete/extract pages, unlock, and protect PDFs locally in your browser.",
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

function ConverterRouteView() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: "Universal File Converter (Image, PDF, Office, Audio & ZIP) | SarkariFormat",
      description:
        "Convert JPG, PNG, WebP, SVG, ICO, PDF, DOCX, XLSX, PPTX, CSV, JSON, Audio to WAV, and ZIP files 100% locally in your browser with zero uploads.",
      pathname: pathname || "/converter/",
      faqs: HOMEPAGE_FAQS,
    });
  }, [pathname]);

  return (
    <>
      <Suspense fallback={<TabLoadingFallback label="Loading file converter..." />}>
        <ConverterTab />
      </Suspense>
      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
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
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#D97706] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-md"
      >
        Skip to main content
      </a>
      <Navbar />
      <div className="print:hidden">
        <SponsorBanner />
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-7xl space-y-6 px-4 py-6 focus:outline-none sm:px-6 sm:py-8"
      >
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
          <Route path="/converter" element={<ConverterRouteView />} />
          <Route
            path="/all-exams"
            element={
              <Suspense fallback={<TabLoadingFallback label="Loading exam directory..." />}>
                <AllExamsDirectoryPage />
              </Suspense>
            }
          />
          <Route
            path="/privacy"
            element={
              <Suspense fallback={<TabLoadingFallback label="Loading privacy policy..." />}>
                <PrivacyPolicyPage />
              </Suspense>
            }
          />
          <Route
            path="/terms"
            element={
              <Suspense fallback={<TabLoadingFallback label="Loading terms of service..." />}>
                <TermsPage />
              </Suspense>
            }
          />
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
            element={<Navigate to="/nta-neet-postcard-photo-resizer/" replace />}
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

      {/* Single-Column Maker's Note Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-[#F8FAFC]/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-sm font-bold tracking-tight text-slate-800">
              A note from the maker
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Every exam season, thousands of applicants get stuck on the final
              upload screen—not because of their preparation, but because a
              signature has a yellow phone-camera shadow or a photo is 4 KB over
              the portal limit. I built SarkariFormat as a free, ad-free utility
              that runs right inside your browser so your documents stay on your
              device and you never have to visit a cyber cafe just to resize a
              JPG.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <nav
              aria-label="Footer quick links"
              className="flex flex-wrap items-center gap-x-5 gap-y-2"
            >
              <Link
                to="/"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800 hover:underline"
              >
                All Exams
              </Link>
              <Link
                to="/pdf/"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800 hover:underline"
              >
                PDF Problem Solver
              </Link>
              <Link
                to="/converter/"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800 hover:underline"
              >
                Converter
              </Link>
              <Link
                to="/checklist/"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800 hover:underline"
              >
                Exam Checklist
              </Link>
              <a
                href="https://quiz.sarkariformat.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800 hover:underline"
              >
                Live Quiz ↗
              </a>
              <Link
                to="/all-exams/"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800 hover:underline"
              >
                All Exams Directory
              </Link>
              <Link
                to="/privacy/"
                className="font-medium text-slate-700 transition-colors hover:text-indigo-700 hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms/"
                className="font-medium text-slate-700 transition-colors hover:text-indigo-700 hover:underline"
              >
                Terms
              </Link>
            </nav>

            <p className="text-xs font-medium text-slate-600">
              Files never leave your browser
            </p>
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
      <BackToTop />
      </div>
    </LanguageProvider>
  );
}
