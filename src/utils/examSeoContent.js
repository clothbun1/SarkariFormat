import {
  EXAM_PRESETS,
  SEO_TOOL_LANDINGS,
  findSeoLandingBySlug,
  formatCmDimensions,
  getPortalUrl,
} from "../data/examPresets.js";

export const DEFAULT_OG_IMAGE_PATH = "/og-image.png";

export function getOgImagePath(slug) {
  if (!slug) return DEFAULT_OG_IMAGE_PATH;
  return `/og/${slug}.png`;
}

export function buildLandingSeoContent(slug) {
  const match = findSeoLandingBySlug(slug);
  if (!match) return null;

  if (match.type === "tool") {
    const tool = match.data;
    const faqs = [
      {
        q: `What is the official ${tool.docType} limit for ${tool.exam}?`,
        a: `${tool.exam} requires ${tool.dimensionsLabel} in ${tool.format} format, with a file size between ${tool.minKB} KB and ${tool.maxKB} KB (recommended target ~${tool.targetKB} KB).`,
      },
      {
        q: `Why does ${tool.portalUrl.replace(/^https?:\/\//, "")} reject my PDF or signature upload?`,
        a: `Government portals enforce strict file size ceilings (such as 100 KB for BPSC or 400 KB for RRB), A4 page sizing, and block password-protected files like raw e-Aadhaar PDFs.`,
      },
      {
        q: "Does SarkariFormat upload my certificates or Aadhaar to any server?",
        a: "No. Everything runs 100% locally inside your browser using HTML5 Canvas, pdfjs-dist, and pdf-lib. Your files never leave your device.",
      },
      {
        q: `How do I keep scanned text crisp under ${tool.maxKB} KB?`,
        a: "Enable Grayscale / Document Enhance when compressing multi-page or dense text scans—it turns off-white shadows pure white while keeping stamps and text sharp.",
      },
    ];

    const relatedItems = (tool.relatedSlugs || [])
      .map((relSlug) => {
        const found = findSeoLandingBySlug(relSlug);
        if (!found) return null;
        return {
          slug: relSlug,
          title: `${found.data.exam} — ${found.data.docType}`,
          sub:
            found.type === "tool"
              ? `${found.data.minKB}–${found.data.maxKB} KB • ${found.data.format}`
              : `${found.data.widthPx}×${found.data.heightPx} px • ${found.data.minKB}–${found.data.maxKB} KB`,
        };
      })
      .filter(Boolean);

    return {
      kind: tool.kind,
      tool,
      slug: tool.slug,
      category: tool.category,
      exam: tool.exam,
      docType: tool.docType,
      h1: tool.h1,
      metaTitle: tool.metaTitle,
      metaDescription: tool.metaDescription,
      dimensionsLabel: tool.dimensionsLabel,
      cmLabel: tool.cmLabel,
      dpi: tool.dpi,
      format: tool.format,
      minKB: tool.minKB,
      maxKB: tool.maxKB,
      targetKB: tool.targetKB,
      autoFilename: tool.autoFilename,
      portalUrl: tool.portalUrl,
      ogImagePath: getOgImagePath(tool.slug),
      ogImageAlt: `${tool.exam} ${tool.docType} official size (${tool.dimensionsLabel}, ${tool.minKB}-${tool.maxKB} KB) preview card for SarkariFormat`,
      faqs,
      relatedItems,
    };
  }

  const preset = match.data;
  const portalUrl = getPortalUrl(preset.exam, preset.category);
  const cmLabel = formatCmDimensions(
    preset.widthPx,
    preset.heightPx,
    preset.dpi
  );
  const title = `${preset.exam} ${preset.docType} Resizer Online — Exact KB & Pixels | SarkariFormat`;
  const description = `Free online ${preset.exam} ${preset.docType} resizer. Crop and compress to exact official dimensions (${preset.widthPx}x${preset.heightPx} px, ${preset.minKB}-${preset.maxKB} KB) for official portal upload. 100% private in-browser.`;

  const faqs = [
    {
      q: `What is the official ${preset.docType} size for ${preset.exam}?`,
      a: `For ${preset.exam}, the ${preset.docType} must be ${preset.widthPx} × ${preset.heightPx} px (${cmLabel} at ${preset.dpi} DPI) in JPG format, strictly between ${preset.minKB} KB and ${preset.maxKB} KB (ideal target ~${preset.targetKB} KB).`,
    },
    {
      q: `Why does ${preset.exam} reject files under ${preset.minKB} KB or over ${preset.maxKB} KB?`,
      a:
        preset.minKB >= 20
          ? `${preset.exam} enforces both a strict ${preset.minKB} KB minimum floor and a ${preset.maxKB} KB ceiling. Files that are too small fail server validation just like oversized files—SarkariFormat targets ~${preset.targetKB} KB automatically.`
          : `${preset.exam} rejects uploads outside ${preset.minKB}–${preset.maxKB} KB or with wrong aspect ratios. SarkariFormat automatically locks the crop ratio and targets ~${preset.targetKB} KB.`,
    },
    {
      q: `What filename should I upload to ${portalUrl.replace(/^https?:\/\//, "")}?`,
      a: `SarkariFormat automatically names your download "${preset.autoFilename}" to match ${preset.exam} portal naming rules cleanly without spaces or special characters.`,
    },
    {
      q: "Does this tool upload my photo or signature to a server?",
      a: "No. SarkariFormat processes all files 100% locally in your browser. Zero server uploads.",
    },
  ];

  if (preset.livePhotoWarning) {
    faqs.push({
      q: `Are there any special ${preset.exam} portal rules to follow?`,
      a: preset.livePhotoWarning,
    });
  }

  const sameExamSiblings = EXAM_PRESETS.filter(
    (p) => p.exam === preset.exam && p.slug !== preset.slug
  ).map((p) => ({
    slug: p.slug,
    title: `${p.exam} — ${p.docType}`,
    sub: `${p.widthPx}×${p.heightPx} px • ${p.minKB}–${p.maxKB} KB`,
  }));

  const fallbackTools = SEO_TOOL_LANDINGS.slice(0, 3).map((t) => ({
    slug: t.slug,
    title: `${t.exam} — ${t.docType}`,
    sub: `${t.minKB}–${t.maxKB} KB • ${t.format}`,
  }));

  const relatedItems = [...sameExamSiblings, ...fallbackTools].slice(0, 5);

  return {
    kind: "preset",
    preset,
    slug: preset.slug,
    category: preset.category,
    exam: preset.exam,
    docType: preset.docType,
    h1: `${preset.exam} ${preset.docType} Resizer & Compressor — Exact Official Dimensions`,
    metaTitle: title,
    metaDescription: description,
    dimensionsLabel: `${preset.widthPx} × ${preset.heightPx} px`,
    cmLabel,
    dpi: preset.dpi,
    format: "JPG",
    minKB: preset.minKB,
    maxKB: preset.maxKB,
    targetKB: preset.targetKB,
    autoFilename: preset.autoFilename,
    portalUrl,
    ogImagePath: getOgImagePath(preset.slug),
    ogImageAlt: `${preset.exam} ${preset.docType} official specs (${preset.widthPx}x${preset.heightPx} px, ${preset.minKB}-${preset.maxKB} KB) preview card for SarkariFormat`,
    faqs,
    relatedItems,
  };
}
