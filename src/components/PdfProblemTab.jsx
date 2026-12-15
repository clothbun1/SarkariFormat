import { NavLink, useParams } from "react-router-dom";
import {
  Combine,
  Crop,
  FileText,
  Files,
  Image as ImageIcon,
  LayoutGrid,
  ShieldCheck,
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

export const PDF_TOOL_GROUPS = [
  {
    groupLabel: "Core Tools",
    tools: [
      { id: "compress", label: "Compress PDF", icon: Minimize2 },
      { id: "jpg-to-pdf", label: "JPG to PDF", icon: Files },
      { id: "merge", label: "Merge PDF", icon: Combine },
      { id: "pdf-to-jpg", label: "PDF to JPG", icon: FileText },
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

const VALID_SUBTOOLS = new Set(
  PDF_TOOL_GROUPS.flatMap((g) => g.tools.map((t) => t.id))
);

export default function PdfProblemTab({ initialSubTool = "compress" }) {
  const { subTool } = useParams();
  const activeSubTool = VALID_SUBTOOLS.has(subTool)
    ? subTool
    : VALID_SUBTOOLS.has(initialSubTool)
      ? initialSubTool
      : "compress";

  return (
    <section
      aria-labelledby="pdf-problem-heading"
      className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white"
    >
      {/* Header + Two-Group Sub-Navigation */}
      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id="pdf-problem-heading"
              className="font-display text-xl font-extrabold text-stone-900 sm:text-2xl"
            >
              PDF Problem Solver
            </h1>
            <p className="text-xs text-stone-600 sm:text-sm">
              10 client-side PDF tools for Indian Central &amp; State exam forms
            </p>
          </div>

          <div
            role="status"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF8F5] px-3.5 py-1.5 text-xs font-semibold text-stone-700"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-600" strokeWidth={1.5} aria-hidden="true" />
            <span>100% Private — Processed locally in your browser.</span>
          </div>
        </div>

        {/* Two Compact Sub-Navigation Groups */}
        <nav
          aria-label="PDF Problem utilities"
          className="mt-4 space-y-2.5 border-t border-stone-200 pt-4"
        >
          {PDF_TOOL_GROUPS.map((group) => (
            <div
              key={group.groupLabel}
              className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5"
            >
              <span className="w-28 shrink-0 text-[11px] font-bold tracking-wider text-stone-500 uppercase">
                {group.groupLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {group.tools.map((tool) => {
                  const Icon = tool.icon;
                  const active = activeSubTool === tool.id;
                  return (
                    <NavLink
                      key={tool.id}
                      to={`/pdf-tools/${tool.id}/`}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-rose-200 bg-rose-100/80 text-rose-800"
                          : "border-stone-200 bg-white text-stone-700 hover:border-rose-300 hover:text-stone-900"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      {tool.shortLabel ? (
                        <>
                          <span className="sm:hidden">{tool.shortLabel}</span>
                          <span className="hidden sm:inline">{tool.label}</span>
                        </>
                      ) : (
                        <span>{tool.label}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Active Sub-Tool Workspace */}
      <div className="p-5 sm:p-6">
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
