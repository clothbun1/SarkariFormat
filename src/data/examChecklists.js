/**
 * Dynamic Exam Document Checklists derived directly from EXAM_PRESETS.
 * Never duplicates dimension/KB specs; adds supporting PDF certificate rules per exam.
 */

import { EXAM_CATEGORIES, EXAM_PRESETS, PRESET_HINTS } from "./examPresets";

const LIVE_ONLY_PHOTO_IDS = new Set([
  "ssc-photo",
  "rrb-photo",
  "bpsc-photo",
]);

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getSupportingPdfDocs(exam, category) {
  const slug = slugify(exam);

  if (exam.startsWith("BPSC")) {
    return [
      {
        id: `${slug}-pdf-10th`,
        title: "10th / Matriculation Marksheet & Certificate",
        format: "PDF",
        dimensions: "A4 (210 × 297 mm)",
        kbRange: "Max 100 KB",
        strictCapKB: 100,
        note: "Strict 100 KB BPSC limit — use Grayscale Text Enhance if multi-page or dense scan.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "compress",
        },
      },
      {
        id: `${slug}-pdf-domicile`,
        title: "Domicile / Permanent Residence Certificate",
        format: "PDF",
        dimensions: "A4 (210 × 297 mm)",
        kbRange: "Max 100 KB",
        strictCapKB: 100,
        note: "Required for Bihar state reservation & fee benefits.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "compress",
        },
      },
      {
        id: `${slug}-pdf-caste`,
        title: "Caste / EWS / OBC-NCL Certificate (if applicable)",
        format: "PDF",
        dimensions: "A4 (210 × 297 mm)",
        kbRange: "Max 100 KB",
        strictCapKB: 100,
        note: "Keep under 100 KB with crisp readable certificate number.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "compress",
        },
      },
    ];
  }

  if (exam.startsWith("RRB")) {
    return [
      {
        id: `${slug}-pdf-scst`,
        title: "SC / ST Free Travel Pass & Caste Certificate (if applicable)",
        format: "PDF",
        dimensions: "A4 (210 × 297 mm)",
        kbRange: "Max 400 KB",
        strictCapKB: 400,
        note: "rrbapply.gov.in allows up to 400 KB PDF for SC/ST railway pass.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "compress",
        },
      },
      {
        id: `${slug}-pdf-qualifying`,
        title: "10th / ITI / Diploma / Degree Marksheet",
        format: "PDF",
        dimensions: "A4 (210 × 297 mm)",
        kbRange: "Max 400 KB",
        strictCapKB: 400,
        note: "Merge multi-page marksheets or compress under 400 KB.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "compress",
        },
      },
    ];
  }

  if (
    exam.startsWith("UPSC") ||
    category === "Entrance / NTA"
  ) {
    return [
      {
        id: `${slug}-pdf-10th`,
        title: "Class 10th / Birth Proof Certificate",
        format: "PDF",
        dimensions: "A4 (210 × 297 mm)",
        kbRange: "50–300 KB",
        strictCapKB: 300,
        note: "Standard NTA / UPSC PDF certificate range.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "compress",
        },
      },
      {
        id: `${slug}-pdf-category`,
        title: "Category / EWS / OBC-NCL / PwBD (UDID) Certificate",
        format: "PDF",
        dimensions: "A4 (210 × 297 mm)",
        kbRange: "50–300 KB",
        strictCapKB: 300,
        note: "If applicable — ensure certificate authority & date are legible.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "compress",
        },
      },
      {
        id: `${slug}-pdf-id`,
        title: "Photo ID Proof (e-Aadhaar / e-PAN — unlock if protected)",
        format: "PDF",
        dimensions: "A4 (Unlocked)",
        kbRange: "50–300 KB",
        strictCapKB: 300,
        note: "Portals reject password-protected e-Aadhaar/e-PAN PDFs; unlock first.",
        toolAction: {
          label: "Open Tool →",
          tab: "pdf-problem",
          pdfSubTool: "unlock",
        },
      },
    ];
  }

  return [
    {
      id: `${slug}-pdf-marksheet`,
      title: "10th / 12th / Qualifying Marksheet PDF",
      format: "PDF",
      dimensions: "A4 (210 × 297 mm)",
      kbRange: "50–300 KB",
      strictCapKB: 300,
      note: "Combine front/back scans or compress cleanly under 300 KB.",
      toolAction: {
        label: "Open Tool →",
        tab: "pdf-problem",
        pdfSubTool: "compress",
      },
    },
    {
      id: `${slug}-pdf-domicile-caste`,
      title: "Domicile / Caste / EWS Certificate (if applicable)",
      format: "PDF",
      dimensions: "A4 (210 × 297 mm)",
      kbRange: "50–300 KB",
      strictCapKB: 300,
      note: "Keep official stamp and QR/barcode clear.",
      toolAction: {
        label: "Open Tool →",
        tab: "pdf-problem",
        pdfSubTool: "compress",
      },
    },
    {
      id: `${slug}-pdf-id`,
      title: "Photo ID (e-Aadhaar / e-PAN — unlock if password-protected)",
      format: "PDF",
      dimensions: "A4 (Unlocked)",
      kbRange: "Under 300 KB",
      strictCapKB: 300,
      note: "Remove password protection before uploading to government portals.",
      toolAction: {
        label: "Open Tool →",
        tab: "pdf-problem",
        pdfSubTool: "unlock",
      },
    },
  ];
}

export function buildAllExamChecklists() {
  const examMap = new Map();

  for (const preset of EXAM_PRESETS) {
    const key = `${preset.category}::${preset.exam}`;
    if (!examMap.has(key)) {
      examMap.set(key, {
        id: slugify(`${preset.category}-${preset.exam}`),
        category: preset.category,
        exam: preset.exam,
        presets: [],
      });
    }
    examMap.get(key).presets.push(preset);
  }

  const categoryOrder = new Map(
    EXAM_CATEGORIES.map((c, idx) => [c.id, idx])
  );

  const grouped = Array.from(examMap.values()).sort((a, b) => {
    const ca = categoryOrder.get(a.category) ?? 99;
    const cb = categoryOrder.get(b.category) ?? 99;
    if (ca !== cb) return ca - cb;
    return 0;
  });

  return grouped.map((group) => {
    const uploadItems = group.presets.map((preset) => {
      const isLiveOnly =
        Boolean(preset.livePhotoOnly) || LIVE_ONLY_PHOTO_IDS.has(preset.id);

      if (isLiveOnly) {
        return {
          id: `${group.id}-${preset.id}`,
          title: "Photograph — Live Webcam Capture on Portal (No File Upload Needed)",
          format: "Live Webcam",
          dimensions: `Legacy/Scribe OTR: ${preset.widthPx}×${preset.heightPx} px`,
          kbRange: `${preset.minKB}–${preset.maxKB} KB (OTR only)`,
          strictMinFloor: null,
          filename: preset.autoFilename,
          note: preset.livePhotoWarning,
          isLiveOnly: true,
          toolAction: {
            label: "Open Resizer (OTR) →",
            tab: "resizer",
            presetId: preset.id,
          },
        };
      }

      const hint = PRESET_HINTS[preset.id];
      const combinedNote =
        preset.livePhotoWarning ||
        (preset.autoEnableNameDate
          ? "Candidate Name & Date of Photo strip auto-enabled on output."
          : hint || null);

      return {
        id: `${group.id}-${preset.id}`,
        title: preset.docType,
        format: "JPG",
        dimensions: `${preset.widthPx}×${preset.heightPx} px • ${preset.dpi} DPI`,
        kbRange: `${preset.minKB}–${preset.maxKB} KB`,
        strictMinFloor: preset.minKB >= 20 ? preset.minKB : null,
        filename: preset.autoFilename,
        note: combinedNote,
        isLiveOnly: false,
        toolAction: {
          label: "Open Tool →",
          tab: "resizer",
          presetId: preset.id,
        },
      };
    });

    const supportingDocs = getSupportingPdfDocs(group.exam, group.category);

    const keywords = Array.from(
      new Set(
        group.presets.flatMap((p) =>
          Array.isArray(p.keywords) ? p.keywords : []
        )
      )
    );

    return {
      id: group.id,
      category: group.category,
      exam: group.exam,
      keywords,
      presetCount: uploadItems.length,
      items: [...uploadItems, ...supportingDocs],
    };
  });
}

export const ALL_EXAM_CHECKLISTS = buildAllExamChecklists();
