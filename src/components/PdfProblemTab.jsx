import { NavLink, useParams } from "react-router-dom";
import {
  BookOpenText,
  Combine,
  Crop,
  FileOutput,
  FileSpreadsheet,
  FileText,
  Files,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  LockOpen,
  Minimize2,
  PenTool,
  Presentation,
  RefreshCw,
  RotateCw,
  Scissors,
  ShieldCheck,
  Stamp,
  Trash2,
  Type,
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
import EditTextPdfTool from "./pdf/EditTextPdfTool";
import SummarizePdfTool from "./pdf/SummarizePdfTool";
import SignPdfTool from "./pdf/SignPdfTool";
import PdfConverterTool from "./pdf/PdfConverterTool";
import PdfToExcelTool from "./pdf/PdfToExcelTool";
import DeletePagesPdfTool from "./pdf/DeletePagesPdfTool";
import PdfToPptxTool from "./pdf/PdfToPptxTool";
import ExtractPagesPdfTool from "./pdf/ExtractPagesPdfTool";
import ProtectPdfTool from "./pdf/ProtectPdfTool";
import WatermarkPdfTool from "./pdf/WatermarkPdfTool";

export const PDF_TOOL_GROUPS = [
  {
    groupLabel: "Core & Edit",
    tools: [
      { id: "merge", label: "Merge", icon: Combine },
      { id: "compress", label: "Compress", icon: Minimize2 },
      { id: "edit-text", label: "Edit Text", icon: Type },
      { id: "split", label: "Split", icon: Scissors },
      { id: "summarize", label: "Summarize", icon: BookOpenText },
      { id: "sign", label: "Sign", icon: PenTool },
      { id: "watermark", label: "Watermark", icon: Stamp },
    ],
  },
  {
    groupLabel: "Convert",
    tools: [
      {
        id: "pdf-converter",
        label: "PDF Converter (PDF / Image / Word / Excel / PPT)",
        shortLabel: "PDF Converter",
        icon: RefreshCw,
      },
      { id: "pdf-to-excel", label: "PDF to Excel", icon: FileSpreadsheet },
      { id: "pdf-to-pptx", label: "PDF to PowerPoint", icon: Presentation },
      { id: "jpg-to-pdf", label: "JPG to PDF", icon: Files },
      { id: "pdf-to-jpg", label: "PDF to JPG", icon: FileText },
      { id: "pdf-to-png", label: "PDF to PNG", icon: ImageIcon },
    ],
  },
  {
    groupLabel: "Pages & Security",
    tools: [
      { id: "delete-pages", label: "Delete Pages", icon: Trash2 },
      { id: "extract-pages", label: "Extract Pages", icon: FileOutput },
      { id: "organize", label: "Organize Pages", icon: LayoutGrid },
      { id: "rotate", label: "Rotate", icon: RotateCw },
      { id: "crop", label: "Crop", icon: Crop },
      { id: "unlock", label: "Unlock", icon: LockOpen },
      { id: "protect", label: "Protect", icon: Lock },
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
      className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white"
    >
      {/* Header + Multi-Group Sub-Navigation */}
      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id="pdf-problem-heading"
              className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl"
            >
              PDF Problem Solver
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              Complete browser-based PDF suite — merge, compress, edit text, summarize, sign, convert &amp; protect locally
            </p>
          </div>

          <div
            role="status"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
            <span>100% Private — Processed locally in your browser.</span>
          </div>
        </div>

        {/* Sub-Navigation Groups */}
        <nav
          aria-label="PDF Problem utilities"
          className="mt-4 space-y-2.5 border-t border-slate-200 pt-4"
        >
          {PDF_TOOL_GROUPS.map((group) => (
            <div
              key={group.groupLabel}
              className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-2.5"
            >
              <span className="w-28 shrink-0 pt-1 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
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
                          ? "border-indigo-200 bg-indigo-100/80 text-indigo-800"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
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
        {activeSubTool === "merge" && <MergePdfTool />}
        {activeSubTool === "compress" && <CompressPdfTool />}
        {activeSubTool === "edit-text" && <EditTextPdfTool />}
        {activeSubTool === "split" && <SplitPdfTool />}
        {activeSubTool === "summarize" && <SummarizePdfTool />}
        {activeSubTool === "sign" && <SignPdfTool />}
        {activeSubTool === "watermark" && <WatermarkPdfTool />}
        {activeSubTool === "pdf-converter" && <PdfConverterTool />}
        {activeSubTool === "pdf-to-excel" && <PdfToExcelTool />}
        {activeSubTool === "pdf-to-pptx" && <PdfToPptxTool />}
        {activeSubTool === "jpg-to-pdf" && <JpgToPdfTool />}
        {activeSubTool === "pdf-to-jpg" && <PdfToJpgTool />}
        {activeSubTool === "pdf-to-png" && <PdfToPngTool />}
        {activeSubTool === "delete-pages" && <DeletePagesPdfTool />}
        {activeSubTool === "extract-pages" && <ExtractPagesPdfTool />}
        {activeSubTool === "organize" && <OrganizePdfTool />}
        {activeSubTool === "rotate" && <RotatePdfTool />}
        {activeSubTool === "crop" && <CropPdfTool />}
        {activeSubTool === "unlock" && <UnlockPdfTool />}
        {activeSubTool === "protect" && <ProtectPdfTool />}
      </div>
    </section>
  );
}
