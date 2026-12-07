import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link, Route, Routes, useLocation, useParams } from "react-router-dom";
import Navbar from "./components/Navbar";
import SponsorBanner from "./components/SponsorBanner";
import ExamSelector from "./components/ExamSelector";
import PhotoSignatureResizer from "./components/PhotoSignatureResizer";
import ExamReferenceTable from "./components/ExamReferenceTable";
import EmailSignupBar from "./components/EmailSignupBar";
import MockTestPromoSection from "./components/MockTestPromoSection";
import AdSlot from "./components/AdSlot";
import FaqSection from "./components/FaqSection";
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
const BpscKitTab = lazy(() => import("./components/BpscKitTab"));
const AllExamsChecklistTab = lazy(() =>
  import("./components/AllExamsChecklistTab")
);
const QuickHindiTransliteratorModal = lazy(() =>
  import("./components/QuickHindiTransliteratorModal")
);
const ExamLandingPage = lazy(() => import("./pages/ExamLandingPage"));

function TabLoadingFallback({ label = "Loading tool..." }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-xs font-medium text-slate-500 shadow-sm">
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

const BPSC_PRESET_LINKS = [
  { label: "BPSC Photograph", slug: "bpsc-photo-resizer", meta: "250×250 px • 10–25 KB" },
  { label: "BPSC English Sign", slug: "bpsc-english-signature-resizer", meta: "300×180 px • 5–20 KB" },
  { label: "BPSC Hindi Sign", slug: "bpsc-hindi-signature-resizer", meta: "300×180 px • 5–20 KB" },
  { label: "100 KB PDF Compressor", slug: "bpsc-100kb-pdf-compressor", meta: "Max 100 KB • A4 PDF" },
];

function ResizerRouteView({
  customConfig,
  onCustomConfigChange,
  onOpenHindiHelper,
  isCustomRoute = false,
}) {
  const { categorySlug } = useParams();
  const categoryId = categorySlug ? categorySlugToId(categorySlug) : null;

  const isInvalidCategory = Boolean(categorySlug && !categoryId);

  const selectedPresetId = useMemo(() => {
    if (isCustomRoute) return CUSTOM_PRESET_ID;
    if (categoryId) {
      const firstInCategory = EXAM_PRESETS.find((p) => p.category === categoryId);
      if (firstInCategory) return firstInCategory.id;
    }
    return "ssc-signature";
  }, [isCustomRoute, categoryId]);

  const activeSpec = useMemo(() => {
    if (selectedPresetId === CUSTOM_PRESET_ID) {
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
        docType: `${customConfig.width}×${customConfig.height} ${customConfig.unit}`,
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
      EXAM_PRESETS.find((p) => p.id === selectedPresetId) || EXAM_PRESETS[0]
    );
  }, [selectedPresetId, customConfig]);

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
      });
      return;
    }

    applyHomepageSeo();
  }, [isInvalidCategory, isCustomRoute, categoryId, categorySlug]);

  if (isInvalidCategory) {
    return (
      <Suspense fallback={<TabLoadingFallback label="Loading page..." />}>
        <ExamLandingPage onOpenHindiHelper={onOpenHindiHelper} />
      </Suspense>
    );
  }

  return (
    <>
      <div className="space-y-5">
        <ExamSelector
          selectedPresetId={selectedPresetId}
          customConfig={customConfig}
          onCustomConfigChange={onCustomConfigChange}
        />
        <PhotoSignatureResizer
          activeSpec={activeSpec}
          onOpenHindiHelper={onOpenHindiHelper}
        />
      </div>

      <div className="space-y-6 print:hidden">
        <AdSlot slotId="below-workspace" />
        <EmailSignupBar />
        <MockTestPromoSection />
        <ExamReferenceTable selectedPresetId={selectedPresetId} />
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
      title: "BPSC Dual Signature & 100 KB Certificate PDF Kit | SarkariFormat",
      description:
        "Resize BPSC English and Hindi signatures (300x180 px, 5-20 KB) and compress certificates under 100 KB A4 PDF for bpsconline.bihar.gov.in.",
      pathname: pathname || "/bpsc",
      imagePath: "/og/bpsc-dual-signature.png",
    });
  }, [pathname]);

  return (
    <>
      <div className="space-y-4">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold tracking-wider text-blue-900 uppercase">
                BPSC Presets &amp; Direct Links
              </span>
              <p className="text-xs text-slate-600">
                Quick-switch between dedicated BPSC tools or process all 3 documents below:
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BPSC_PRESET_LINKS.map((item) => (
                <Link
                  key={item.slug}
                  to={`/${item.slug}`}
                  className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-900 hover:bg-blue-900 hover:text-white"
                >
                  {item.label} ({item.meta})
                </Link>
              ))}
            </div>
          </div>
        </div>

        <Suspense fallback={<TabLoadingFallback label="Loading BPSC Kit..." />}>
          <BpscKitTab onOpenHindiHelper={onOpenHindiHelper} />
        </Suspense>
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
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar onOpenHindiHelper={() => setHindiModalOpen(true)} />
      <div className="print:hidden">
        <SponsorBanner />
      </div>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6 sm:py-7">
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

      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500 print:hidden">
        <p className="font-semibold text-slate-700">
          &copy; SarkariFormat — Fast, Private Document Tools for Indian Exam
          Forms
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          SarkariFormat processes all files 100% locally in your browser. Zero
          server uploads.
        </p>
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
  );
}
