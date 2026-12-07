import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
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
  CUSTOM_PRESET_ID,
  convertToPx,
} from "./data/examPresets";
import { applyHomepageSeo } from "./utils/seoHelper";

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

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState("resizer");
  const [selectedPresetId, setSelectedPresetId] = useState("ssc-signature");
  const [selectedChecklistExamId, setSelectedChecklistExamId] = useState(
    ALL_EXAM_CHECKLISTS[0]?.id || ""
  );
  const [requestedPdfTool, setRequestedPdfTool] = useState(null);
  const [hindiModalOpen, setHindiModalOpen] = useState(false);
  const [customConfig, setCustomConfig] = useState({
    width: 350,
    height: 450,
    unit: "px",
    dpi: 200,
    minKB: 20,
    maxKB: 50,
  });

  const isHomeRoute = location.pathname === "/";

  useEffect(() => {
    if (isHomeRoute) {
      applyHomepageSeo();
    }
  }, [isHomeRoute]);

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

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    if (!isHomeRoute) {
      navigate("/");
    }
  };

  const handleOpenChecklistForExam = (examName, categoryName) => {
    const match =
      ALL_EXAM_CHECKLISTS.find(
        (c) => c.exam === examName && c.category === categoryName
      ) || ALL_EXAM_CHECKLISTS.find((c) => c.exam === examName);
    if (match) {
      setSelectedChecklistExamId(match.id);
    }
    setActiveTab("checklist");
    if (!isHomeRoute) {
      navigate("/");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenToolFromChecklist = (action) => {
    if (!action) return;
    if (action.tab === "resizer" && action.presetId) {
      setSelectedPresetId(action.presetId);
      setActiveTab("resizer");
    } else if (action.tab === "pdf-problem") {
      setRequestedPdfTool({
        tool: action.pdfSubTool || "compress",
        ts: Date.now(),
      });
      setActiveTab("pdf-problem");
    } else if (action.tab) {
      setActiveTab(action.tab);
    }
    if (!isHomeRoute) {
      navigate("/");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        activeTab={isHomeRoute ? activeTab : ""}
        onTabChange={handleTabChange}
        onOpenHindiHelper={() => setHindiModalOpen(true)}
      />
      <div className="print:hidden">
        <SponsorBanner />
      </div>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6 sm:py-7">
        <Routes>
          <Route
            path="/"
            element={
              <>
                {activeTab === "resizer" ? (
                  <div className="space-y-5">
                    <ExamSelector
                      selectedPresetId={selectedPresetId}
                      onSelectPreset={setSelectedPresetId}
                      customConfig={customConfig}
                      onCustomConfigChange={setCustomConfig}
                      onSwitchToBpscKit={() => setActiveTab("bpsc-kit")}
                      onOpenChecklist={handleOpenChecklistForExam}
                    />
                    <PhotoSignatureResizer
                      activeSpec={activeSpec}
                      onOpenHindiHelper={() => setHindiModalOpen(true)}
                    />
                  </div>
                ) : activeTab === "pdf-problem" ? (
                  <Suspense fallback={<TabLoadingFallback label="Loading PDF tools..." />}>
                    <PdfProblemTab requestedSubTool={requestedPdfTool} />
                  </Suspense>
                ) : activeTab === "checklist" ? (
                  <Suspense fallback={<TabLoadingFallback label="Loading exam checklist..." />}>
                    <AllExamsChecklistTab
                      selectedExamId={selectedChecklistExamId}
                      onSelectExamId={setSelectedChecklistExamId}
                      onOpenTool={handleOpenToolFromChecklist}
                    />
                  </Suspense>
                ) : (
                  <Suspense fallback={<TabLoadingFallback label="Loading BPSC Kit..." />}>
                    <BpscKitTab
                      onOpenHindiHelper={() => setHindiModalOpen(true)}
                    />
                  </Suspense>
                )}

                <div className="space-y-6 print:hidden">
                  {/* Slot 1: Non-intrusive banner safely below workspace / download area */}
                  <AdSlot slotId="below-workspace" />

                  {/* Email capture cleanly below workspace, above Reference Table & FAQ */}
                  <EmailSignupBar />

                  {/* Restored & enhanced Mock Test promotion section */}
                  <MockTestPromoSection />

                  {activeTab === "resizer" && (
                    <ExamReferenceTable
                      selectedPresetId={selectedPresetId}
                      onSelectPreset={setSelectedPresetId}
                    />
                  )}

                  {/* Slot 2: Horizontal banner between Reference Table and FAQ */}
                  <AdSlot slotId="between-table-and-faq" />

                  <FaqSection />
                </div>
              </>
            }
          />
          <Route
            path="/:slug"
            element={
              <>
                <Suspense fallback={<TabLoadingFallback label="Loading exam tool..." />}>
                  <ExamLandingPage
                    onOpenHindiHelper={() => setHindiModalOpen(true)}
                  />
                </Suspense>
                <div className="space-y-6 print:hidden">
                  <AdSlot slotId="below-workspace" />
                  <EmailSignupBar />
                  <MockTestPromoSection />
                </div>
              </>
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
