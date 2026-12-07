import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EXAM_PRESETS, SEO_TOOL_LANDINGS } from "../src/data/examPresets.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const OUTPUT_PATH = path.join(ROOT_DIR, "public", "sitemap.xml");
const ROBOTS_PATH = path.join(ROOT_DIR, "public", "robots.txt");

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

function buildUrlEntry(locPath, priority, changefreq = "weekly") {
  const normalizedPath = locPath === "/" ? "/" : `/${locPath.replace(/^\/+/, "")}`;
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

function generateSitemap() {
  const seenSlugs = new Set();
  const entries = [buildUrlEntry("/", "1.0", "daily")];

  const allLandings = [...EXAM_PRESETS, ...SEO_TOOL_LANDINGS];
  for (const item of allLandings) {
    const slug = item?.slug?.trim();
    if (!slug) {
      throw new Error(`Missing slug on item id="${item?.id || "unknown"}"`);
    }
    if (seenSlugs.has(slug)) {
      throw new Error(`Duplicate slug detected while generating sitemap: "${slug}"`);
    }
    seenSlugs.add(slug);
    entries.push(buildUrlEntry(`/${slug}`, "0.8", "weekly"));
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, xml, "utf8");

  const robotsTxt = [
    "User-agent: *",
    "Allow: /",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
  fs.writeFileSync(ROBOTS_PATH, robotsTxt, "utf8");

  console.log(
    `Generated ${OUTPUT_PATH} (${entries.length} URLs: 1 homepage + ${seenSlugs.size} SEO landing pages) and synced ${ROBOTS_PATH}.`
  );
}

generateSitemap();
