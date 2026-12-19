import {
  EXAM_PRESETS,
  SEO_TOOL_LANDINGS,
  findSeoLandingBySlug,
  formatCmDimensions,
  getPortalUrl,
} from "../data/examPresets.js";
import seoRoutes from "../data/seo-routes.json" with { type: "json" };

const SEO_ROUTE_BY_PATH = new Map(
  seoRoutes.map((entry) => [entry.path, entry])
);

export const DEFAULT_OG_IMAGE_PATH = "/og-image.png";

export function getOgImagePath(slug) {
  if (!slug) return DEFAULT_OG_IMAGE_PATH;
  return `/og/${slug}.png`;
}

export function buildExamFaqs(preset, options = {}) {
  const examName = preset?.exam || "Government Exam";
  const docType = preset?.docType || "Photograph & Signature";
  const widthPx = preset?.widthPx || 350;
  const heightPx = preset?.heightPx || 450;
  const dpi = preset?.dpi || 200;
  const minKB = preset?.minKB ?? 10;
  const maxKB = preset?.maxKB ?? 50;
  const targetKB = preset?.targetKB ?? Math.round((minKB + maxKB) / 2);
  const cmLabel = formatCmDimensions(widthPx, heightPx, dpi);
  const upperExam = examName.toUpperCase();

  let specialRuleNote = "";
  if (upperExam.includes("DSSSB")) {
    specialRuleNote =
      " Note that DSSSB also requires a 5×7 inch postcard photograph (480×672 px, 50–300 KB) showing the upper half of the body and separate Left/Right thumb impressions (110×140 px, 10–40 KB).";
  } else if (upperExam.includes("BPSC")) {
    specialRuleNote =
      " BPSC Online also requires separate English and Hindi signatures (300×180 px, 5–20 KB each) and certificate PDFs compressed strictly under 100 KB.";
  } else if (upperExam.includes("IBPS") || upperExam.includes("SBI")) {
    specialRuleNote =
      " IBPS and SBI portals also require a handwritten declaration (800×400 px, 50–100 KB) and left thumb impression (240×240 px, 20–50 KB).";
  } else if (upperExam.includes("INDIA POST") || upperExam.includes("GDS")) {
    specialRuleNote =
      " Note: These starter dimensions match standard India Post Gramin Dak Sevak (GDS) guidelines; always cross-check your active indiapostgdsonline.gov.in notification circular before uploading.";
  } else if (preset?.livePhotoWarning) {
    specialRuleNote = ` ${preset.livePhotoWarning}`;
  }

  return [
    {
      q: `What are the official photo and signature dimensions for ${examName}?`,
      a:
        options.dimensionsAnswer ||
        `For ${examName} (${docType}), the required canvas size is ${widthPx} × ${heightPx} px (${cmLabel} at ${dpi} DPI) in JPG format with a file size between ${minKB} KB and ${maxKB} KB (target ~${targetKB} KB).${specialRuleNote}`,
    },
    {
      q: `Why does the ${examName} portal reject files smaller than ${minKB} KB or larger than ${maxKB} KB?`,
      a: `Official ${examName} upload servers validate both a strict ${minKB} KB minimum floor and a ${maxKB} KB maximum ceiling. Files under ${minKB} KB fail low-detail validation while files over ${maxKB} KB fail upload limits; SarkariFormat automatically targets ~${targetKB} KB inside the safe window.`,
    },
    {
      q: `How do I make my ${examName} signature or thumb background pure white?`,
      a: "Upload a phone scan of your dark-ink signature or thumb impression on plain white paper. SarkariFormat automatically lifts yellow lighting, paper shadows, and ruled lines into pure white (#FFFFFF) while keeping ink strokes and biometric ridges sharp.",
    },
    {
      q: "Are my photos and signatures uploaded to any server?",
      a: "No. All cropping, background whitening, DPI tagging, and KB compression runs 100% locally inside your browser using HTML5 Canvas. Your documents never leave your device.",
    },
  ];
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

    const seoEntry = SEO_ROUTE_BY_PATH.get(`/${tool.slug}/`);
    return {
      kind: tool.kind,
      tool,
      slug: tool.slug,
      category: tool.category,
      exam: tool.exam,
      docType: tool.docType,
      h1: tool.h1,
      metaTitle: seoEntry?.title || tool.metaTitle,
      metaDescription: seoEntry?.description || tool.metaDescription,
      schema: seoEntry?.schema || null,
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
  const seoEntry = SEO_ROUTE_BY_PATH.get(`/${preset.slug}/`);
  const title =
    seoEntry?.title ||
    `${preset.exam} ${preset.docType} Resizer Online — Exact KB & Pixels | SarkariFormat`;
  const description =
    seoEntry?.description ||
    `Free online ${preset.exam} ${preset.docType} resizer. Crop and compress to exact official dimensions (${preset.widthPx}x${preset.heightPx} px, ${preset.minKB}-${preset.maxKB} KB) for official portal upload. 100% private in-browser.`;

  const faqs = buildExamFaqs(preset);

  const curatedRelated = Array.isArray(preset.relatedSlugs)
    ? preset.relatedSlugs
        .map((relSlug) => {
          const found = findSeoLandingBySlug(relSlug);
          if (!found || found.data.slug === preset.slug) return null;
          return {
            slug: relSlug,
            title: `${found.data.exam} — ${found.data.docType}`,
            sub:
              found.type === "tool"
                ? `${found.data.minKB}–${found.data.maxKB} KB • ${found.data.format}`
                : `${found.data.widthPx}×${found.data.heightPx} px • ${found.data.minKB}–${found.data.maxKB} KB`,
          };
        })
        .filter(Boolean)
    : [];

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

  const seenRelated = new Set();
  const relatedItems = [...curatedRelated, ...sameExamSiblings, ...fallbackTools]
    .filter((item) => {
      if (seenRelated.has(item.slug)) return false;
      seenRelated.add(item.slug);
      return true;
    })
    .slice(0, 5);

  return {
    kind: "preset",
    preset,
    slug: preset.slug,
    category: preset.category,
    exam: preset.exam,
    docType: preset.docType,
    schema: seoEntry?.schema || null,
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
