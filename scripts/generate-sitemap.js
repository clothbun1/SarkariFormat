import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PRESETS_PATH = path.join(ROOT_DIR, "src", "data", "examPresets.js");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const OUTPUT_PATH = path.join(PUBLIC_DIR, "sitemap.xml");
const ROBOTS_PATH = path.join(PUBLIC_DIR, "robots.txt");

const RAW_SITE_URL = process.env.SITE_URL || "https://sarkariformat.com";
const SITE_URL = RAW_SITE_URL.replace(/\/+$/, "");
const TODAY = new Date().toISOString().split("T")[0];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const ALIAS_SLUGS = new Set(["neet-postcard-photo-resizer"]);

function buildUrlEntry(locPath, priority, changefreq = "weekly") {
  const trimmed = String(locPath || "/").trim().replace(/^\/+|\/+$/g, "");
  const normalizedPath = !trimmed ? "/" : `/${trimmed}/`;
  const loc = `${SITE_URL}${normalizedPath}`;
  return [
    "  <url>",
    `    <loc>${escapeXml(loc)}</loc>`,
    `    <lastmod>${TODAY}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    "  </url>",
  ].join("\n");
}

function extractSlugsFromPresetsSource(sourceText) {
  const slugs = new Set();

  // 1. Direct literal slug fields (e.g. SEO_TOOL_LANDINGS)
  const slugPattern = /slug:\s*["'`]([^"'`]+)["'`],?/g;
  for (const match of sourceText.matchAll(slugPattern)) {
    const slug = match[1].trim();
    if (slug) slugs.add(slug);
  }

  // 2. Parse PRESET_SLUG_OVERRIDES map if present
  const overrides = Object.create(null);
  const overridesBlockMatch = sourceText.match(
    /const\s+PRESET_SLUG_OVERRIDES\s*=\s*\{([\s\S]*?)\};/
  );
  if (overridesBlockMatch) {
    const pairPattern = /["'`]([^"'`]+)["'`]\s*:\s*["'`]([^"'`]+)["'`]/g;
    for (const pair of overridesBlockMatch[1].matchAll(pairPattern)) {
      overrides[pair[1].trim()] = pair[2].trim();
    }
  }

  // 3. Extract RAW_EXAM_PRESETS ids and derive slugs cleanly without importing frontend code
  const rawPresetsBlockMatch = sourceText.match(
    /const\s+RAW_EXAM_PRESETS\s*=\s*\[([\s\S]*?)\n\];/
  );
  if (rawPresetsBlockMatch) {
    const idPattern = /\bid:\s*["'`]([^"'`]+)["'`]/g;
    for (const match of rawPresetsBlockMatch[1].matchAll(idPattern)) {
      const id = match[1].trim();
      if (id) {
        slugs.add(overrides[id] || `${id}-resizer`);
      }
    }
  }

  return Array.from(slugs)
    .filter((s) => !ALIAS_SLUGS.has(s))
    .sort((a, b) => a.localeCompare(b));
}

function generateSitemap() {
  const presetsSource = fs.readFileSync(PRESETS_PATH, "utf8");
  const sortedSlugs = extractSlugsFromPresetsSource(presetsSource);

  const entries = [
    buildUrlEntry("/", "1.0", "daily"),
    buildUrlEntry("/all-exams/", "0.9", "weekly"),
    buildUrlEntry("/converter/", "0.9", "weekly"),
    buildUrlEntry("/privacy/", "0.3", "monthly"),
    buildUrlEntry("/terms/", "0.3", "monthly"),
  ];
  for (const slug of sortedSlugs) {
    entries.push(buildUrlEntry(`/${slug}`, "0.8", "weekly"));
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, xml, "utf8");

  const robotsTxt = [
    "User-agent: *",
    "Allow: /",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
  fs.writeFileSync(ROBOTS_PATH, robotsTxt, "utf8");

  console.log(
    `✓ Sitemap generated with ${entries.length} routes at public/sitemap.xml`
  );
}

generateSitemap();
