import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EXAM_PRESETS, SEO_TOOL_LANDINGS } from "../src/data/examPresets.js";
import { buildLandingSeoContent } from "../src/utils/examSeoContent.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const OG_DIR = path.join(PUBLIC_DIR, "og");
const MANIFEST_PATH = path.join(ROOT_DIR, ".og-manifest.tmp.json");
const PS_SCRIPT = path.join(__dirname, "generate-og-images.ps1");

const SITE_HOST = (process.env.SITE_URL || "https://sarkariformat.com")
  .replace(/^https?:\/\//, "")
  .replace(/\/+$/, "");

function buildCardsManifest() {
  const cards = [
    {
      outputPath: path.join(PUBLIC_DIR, "og-image.png"),
      category: "INDIAN EXAM FORM TOOLKIT",
      title: "Photo, Signature & PDF Resizer for Indian Exams",
      subtitle:
        "Auto-crop, KB target compression, Hindi signature & 100 KB PDF tools for SSC, UPSC, BPSC, RRB, IBPS & NTA.",
      footer: `${SITE_HOST}  •  85+ Exam Presets  •  Zero Server Uploads`,
      cardHeader: "ALL-IN-ONE FORM SUITE",
      metric1Label: "SUPPORTED PRESETS",
      metric1Value: "85+ Official Exam Tools",
      metric1Sub: "Central • State PCS • NTA • Police • Defence",
      metric2Label: "EXACT SIZE CONTROL",
      metric2Value: "5 KB – 400 KB",
      metric3Label: "PRIVACY GUARANTEE",
      metric3Value: "100% Client-Side",
      metric4Label: "POPULAR TOOLS",
      metric4Value: "SSC • UPSC • BPSC • NEET",
    },
  ];

  const seen = new Set();
  const allItems = [...EXAM_PRESETS, ...SEO_TOOL_LANDINGS];

  for (const item of allItems) {
    if (!item?.slug || seen.has(item.slug)) continue;
    seen.add(item.slug);

    const seo = buildLandingSeoContent(item.slug);
    if (!seo) continue;

    const portalHost = seo.portalUrl.replace(/^https?:\/\//, "");
    const title =
      seo.kind === "preset"
        ? `${seo.exam} ${seo.docType} Resizer`
        : seo.h1.split(" — ")[0];

    cards.push({
      outputPath: path.join(OG_DIR, `${seo.slug}.png`),
      category: `${seo.category} • OFFICIAL SPECS`,
      title,
      subtitle: `Crop, align & compress to exact ${portalHost} upload rules locally in your browser.`,
      footer: `${SITE_HOST}/${seo.slug}`,
      cardHeader: "OFFICIAL PORTAL SPEC",
      metric1Label: "DIMENSIONS",
      metric1Value: seo.dimensionsLabel,
      metric1Sub: seo.cmLabel,
      metric2Label: "FILE SIZE LIMIT",
      metric2Value: `${seo.minKB}–${seo.maxKB} KB`,
      metric3Label: "FORMAT & RESOLUTION",
      metric3Value: `${seo.dpi} DPI • ${seo.format}`,
      metric4Label: "AUTO FILENAME",
      metric4Value: seo.autoFilename,
    });
  }

  return cards;
}

function main() {
  const cards = buildCardsManifest();
  fs.mkdirSync(OG_DIR, { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(cards, null, 2), "utf8");

  try {
    const res = spawnSync(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", PS_SCRIPT, "-ManifestPath", MANIFEST_PATH],
      { stdio: "inherit" }
    );
    if (res.status !== 0) {
      throw new Error(`PowerShell generator exited with code ${res.status}`);
    }
  } finally {
    if (fs.existsSync(MANIFEST_PATH)) {
      fs.unlinkSync(MANIFEST_PATH);
    }
  }
}

main();
