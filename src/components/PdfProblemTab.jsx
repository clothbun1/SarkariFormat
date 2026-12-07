import { useEffect, useState } from "react";
import {
  Combine,
  Crop,
  FileImage,
  Files,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  LockOpen,
  Minimize2,
  RotateCw,
  Scissors,
} from "lucide-react";
import CompressPdfTool from "./pdf/CompressPdfTool";
import JpgToPdfTool from "./pdf/JpgToPdfTool";
import MergePdfTool from "./pdf/MergePdfTool";
import PdfToJpgTool from "./pdf/PdfToJpgTool";
import UnlockPdfTool from "./pdf/UnlockPdfTool";
import SplitPdfTool from "./pdf/SplitPdfTool";
import OrganizePdfTool from "./pdf/OrganizePdfTool";
import RotatePdfTool from "./pdf/RotatePdfTool";
import CropPdfTool from "./pdf/CropPdfTool";
import PdfToPngTool from "./pdf/PdfToPngTool";

const TOOL_GROUPS = [
  {
    groupLabel: "Core Tools",
    tools: [
      { id: "compress", label: "Compress PDF", icon: Minimize2 },
      { id: "jpg-to-pdf", label: "JPG to PDF", icon: Files },
      { id: "merge", label: "Merge PDF", icon: Combine },
      { id: "pdf-to-jpg", label: "PDF to JPG", icon: FileImage },
      {
        id: "unlock",
        label: "Unlock PDF (e-Aadhaar / e-PAN)",
        shortLabel: "Unlock PDF",
        icon: LockOpen,
      },
    ],
  },
  {
    groupLabel: "Organize & Edit",
    tools: [
      { id: "split", label: "Split PDF", icon: Scissors },
      { id: "organize", label: "Organize & Delete", icon: LayoutGrid },
      { id: "rotate", label: "Rotate PDF", icon: RotateCw },
      { id: "crop", label: "Crop PDF", icon: Crop },
      { id: "pdf-to-png", label: "PDF to PNG", icon: ImageIcon },
    ],
  },
];

export default function PdfProblemTab({ requestedSubTool = null }) {
  const [activeSubTool, setActiveSubTool] = useState(
    requestedSubTool?.tool || "compress"
  );

  useEffect(() => {
    if (requestedSubTool?.tool) {
      setActiveSubTool(requestedSubTool.tool);
    }
  }, [requestedSubTool]);

  return (
    <section aria-labelledby="pdf-problem-heading" className="space-y-4">
      {/* Header + Two-Group Sub-Navigation */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id="pdf-problem-heading"
              className="text-lg font-bold text-slate-900 sm:text-xl"
            >
              PDF Problem Solver
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              10 client-side PDF tools for Indian Central &amp; State exam forms
            </p>
          </div>

          <div
            role="status"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
          >
            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>100% Private — Processed locally in your browser.</span>
          </div>
        </div>

        {/* Two Compact Sub-Navigation Groups */}
        <div
          role="tablist"
          aria-label="PDF Problem utilities"
          className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5"
        >
          {TOOL_GROUPS.map((group) => (
            <div
              key={group.groupLabel}
              className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5"
            >
              <span className="w-28 shrink-0 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                {group.groupLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {group.tools.map((tool) => {
                  const Icon = tool.icon;
                  const active = activeSubTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveSubTool(tool.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-blue-900 bg-blue-900 text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-white hover:text-blue-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {tool.shortLabel ? (
                        <>
                          <span className="sm:hidden">{tool.shortLabel}</span>
                          <span className="hidden sm:inline">{tool.label}</span>
                        </>
                      ) : (
                        <span>{tool.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Sub-Tool Workspace */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {activeSubTool === "compress" && <CompressPdfTool />}
        {activeSubTool === "jpg-to-pdf" && <JpgToPdfTool />}
        {activeSubTool === "merge" && <MergePdfTool />}
        {activeSubTool === "pdf-to-jpg" && <PdfToJpgTool />}
        {activeSubTool === "unlock" && <UnlockPdfTool />}
        {activeSubTool === "split" && <SplitPdfTool />}
        {activeSubTool === "organize" && <OrganizePdfTool />}
        {activeSubTool === "rotate" && <RotatePdfTool />}
        {activeSubTool === "crop" && <CropPdfTool />}
        {activeSubTool === "pdf-to-png" && <PdfToPngTool />}
      </div>
    </section>
  );
}
