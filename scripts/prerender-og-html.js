import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EXAM_PRESETS, SEO_TOOL_LANDINGS } from "../src/data/examPresets.js";
import { buildLandingSeoContent } from "../src/utils/examSeoContent.js";
import {
  buildSoftwareApplicationSchema,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
} from "../src/utils/seoHelper.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const BASE_HTML_PATH = path.join(DIST_DIR, "index.html");

const SITE_URL = (process.env.SITE_URL || "https://sarkariformat.com").replace(
  /\/+$/,
  ""
);

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function serializeJsonLd(payload) {
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}

const STATIC_SEO_ROUTES = [
  {
    slug: "privacy",
    metaTitle: "Privacy Policy — SarkariFormat",
    metaDescription:
      "Learn how SarkariFormat processes exam photos, signatures, and PDFs 100% locally in your browser with zero server uploads.",
    ogImagePath: "/og-image.png",
    ogImageAlt: "SarkariFormat Privacy Policy — 100% Client-Side Processing",
    faqs: [],
  },
  {
    slug: "terms",
    metaTitle: "Terms of Service — SarkariFormat",
    metaDescription:
      "Terms of Service and official examination disclaimer for using SarkariFormat browser-based photo, signature, and PDF utilities.",
    ogImagePath: "/og-image.png",
    ogImageAlt: "SarkariFormat Terms of Service — Free Exam Document Formatter",
    faqs: [],
  },
];

function buildRouteHeadBlock(seo) {
  const cleanSlug = String(seo.slug || "").trim().replace(/^\/+|\/+$/g, "");
  const pageUrl = cleanSlug ? `${SITE_URL}/${cleanSlug}/` : `${SITE_URL}/`;
  const imagePath = seo.ogImagePath.startsWith("/")
    ? seo.ogImagePath
    : `/${seo.ogImagePath}`;
  const imageUrl = `${SITE_URL}${imagePath}`;
  const appName = seo.metaTitle.split(" | ")[0];

  const softwareSchema = buildSoftwareApplicationSchema({
    name: appName,
    url: pageUrl,
    description: seo.metaDescription,
  });

  const faqSchema =
    seo.faqs?.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: seo.faqs.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.a,
            },
          })),
        }
      : null;

  const lines = [
    `<title>${escapeHtmlText(seo.metaTitle)}</title>`,
    `    <meta name="description" content="${escapeAttr(seo.metaDescription)}" />`,
    `    <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2" />`,
    `    <link rel="alternate icon" type="image/png" href="/icon-192.png?v=2" />`,
    `    <link rel="shortcut icon" href="/favicon.ico?v=2" />`,
    `    <link rel="canonical" href="${escapeAttr(pageUrl)}" />`,
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:site_name" content="SarkariFormat" />`,
    `    <meta property="og:locale" content="en_IN" />`,
    `    <meta property="og:title" content="${escapeAttr(seo.metaTitle)}" />`,
    `    <meta property="og:description" content="${escapeAttr(seo.metaDescription)}" />`,
    `    <meta property="og:url" content="${escapeAttr(pageUrl)}" />`,
    `    <meta property="og:image" content="${escapeAttr(imageUrl)}" />`,
    `    <meta property="og:image:secure_url" content="${escapeAttr(imageUrl)}" />`,
    `    <meta property="og:image:type" content="image/png" />`,
    `    <meta property="og:image:width" content="${OG_IMAGE_WIDTH}" />`,
    `    <meta property="og:image:height" content="${OG_IMAGE_HEIGHT}" />`,
    `    <meta property="og:image:alt" content="${escapeAttr(seo.ogImageAlt)}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeAttr(seo.metaTitle)}" />`,
    `    <meta name="twitter:description" content="${escapeAttr(seo.metaDescription)}" />`,
    `    <meta name="twitter:image" content="${escapeAttr(imageUrl)}" />`,
    `    <meta name="twitter:image:alt" content="${escapeAttr(seo.ogImageAlt)}" />`,
    `    <script type="application/ld+json" id="software-schema">${serializeJsonLd(softwareSchema)}</script>`,
  ];

  if (faqSchema) {
    lines.push(
      `    <script id="faq-schema" type="application/ld+json">${serializeJsonLd(faqSchema)}</script>`
    );
  }

  return lines.join("\n");
}

function prerenderOgHtml() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    throw new Error(`Missing built HTML file at ${BASE_HTML_PATH}. Run vite build first.`);
  }

  let baseHtml = fs.readFileSync(BASE_HTML_PATH, "utf8");
  if (SITE_URL !== "https://sarkariformat.com") {
    baseHtml = baseHtml.replaceAll("https://sarkariformat.com", SITE_URL);
    fs.writeFileSync(BASE_HTML_PATH, baseHtml, "utf8");
  }

  const headTagBlockPattern =
    /<title>[\s\S]*?<script[^>]*id="software-schema"[^>]*>[\s\S]*?<\/script>/i;
  if (!headTagBlockPattern.test(baseHtml)) {
    throw new Error(
      "Could not locate base <title> ... #software-schema block in dist/index.html"
    );
  }

  const seen = new Set();
  const allItems = [...EXAM_PRESETS, ...SEO_TOOL_LANDINGS];
  let writtenCount = 0;

  for (const item of allItems) {
    const slug = item?.slug?.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);

    const seo = buildLandingSeoContent(slug);
    if (!seo) continue;

    const ogImgFile = path.join(DIST_DIR, "og", `${slug}.png`);
    if (!fs.existsSync(ogImgFile)) {
      throw new Error(`Missing Open Graph image asset: ${ogImgFile}`);
    }

    const routeHeadBlock = buildRouteHeadBlock(seo);
    const routeHtml = baseHtml.replace(headTagBlockPattern, routeHeadBlock);

    const routeDir = path.join(DIST_DIR, slug);
    fs.mkdirSync(routeDir, { recursive: true });
    fs.writeFileSync(path.join(routeDir, "index.html"), routeHtml, "utf8");
    writtenCount++;
  }

  for (const staticSeo of STATIC_SEO_ROUTES) {
    const slug = staticSeo.slug;
    if (seen.has(slug)) continue;
    seen.add(slug);

    const routeHeadBlock = buildRouteHeadBlock(staticSeo);
    const routeHtml = baseHtml.replace(headTagBlockPattern, routeHeadBlock);

    const routeDir = path.join(DIST_DIR, slug);
    fs.mkdirSync(routeDir, { recursive: true });
    fs.writeFileSync(path.join(routeDir, "index.html"), routeHtml, "utf8");
    writtenCount++;
  }

  const swDistPath = path.join(DIST_DIR, "sw.js");
  if (fs.existsSync(swDistPath)) {
    const buildTimestamp = String(Date.now());
    const swRaw = fs.readFileSync(swDistPath, "utf8");
    const swStamped = swRaw.replaceAll("__BUILD_TIMESTAMP__", buildTimestamp);
    fs.writeFileSync(swDistPath, swStamped, "utf8");
    console.log(`Stamped service worker cache version: sarkariformat-${buildTimestamp}`);
  }

  console.log(
    `Prerendered static Open Graph & SEO meta HTML for ${writtenCount} landing routes in ${DIST_DIR}.`
  );
}

prerenderOgHtml();
