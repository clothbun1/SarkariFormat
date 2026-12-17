import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const BASE_HTML_PATH = path.join(DIST_DIR, "index.html");
const ROUTES_JSON_PATH = path.join(ROOT_DIR, "src", "data", "seo-routes.json");
const SITEMAP_PATH = path.join(ROOT_DIR, "public", "sitemap.xml");

const SITE_URL = (process.env.SITE_URL || "https://sarkariformat.com").replace(
  /\/+$/,
  ""
);

const SCHEMA_START = "<!-- ROUTE_SCHEMA_START -->";
const SCHEMA_END = "<!-- ROUTE_SCHEMA_END -->";

function escapeHtmlText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function serializeJsonLd(schemaObj) {
  return JSON.stringify(schemaObj).replaceAll("<", "\\u003c");
}

function validateSafePath(routePath) {
  if (typeof routePath !== "string" || !routePath.startsWith("/")) {
    throw new Error(`Invalid route path (must start with '/'): ${routePath}`);
  }
  if (routePath.includes("..") || routePath.includes("\\")) {
    throw new Error(`Unsafe path traversal sequence in route path: ${routePath}`);
  }
  if (!/^\/[a-zA-Z0-9/_-]*$/.test(routePath)) {
    throw new Error(`Unsafe characters in route path: ${routePath}`);
  }
}

function detectSitemapConvention(sitemapXml) {
  const locs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) =>
    m[1].trim()
  );
  if (locs.length === 0) {
    throw new Error("public/sitemap.xml contains zero <loc> entries.");
  }

  const paths = [];
  const seen = new Set();
  for (const loc of locs) {
    const parsed = new URL(loc);
    const p = parsed.pathname || "/";
    if (seen.has(p)) {
      throw new Error(`Duplicate <loc> path in public/sitemap.xml: ${p}`);
    }
    seen.add(p);
    paths.push(p);
  }

  const subPaths = paths.filter((p) => p !== "/");
  const trailingSlashCount = subPaths.filter((p) => p.endsWith("/")).length;
  if (trailingSlashCount > 0 && trailingSlashCount < subPaths.length) {
    throw new Error(
      "Mixed trailing-slash conventions found inside public/sitemap.xml."
    );
  }

  const useTrailingSlash = trailingSlashCount === subPaths.length;
  return { paths, useTrailingSlash };
}

function replaceOrInsertTag(html, regex, replacementTag) {
  if (regex.test(html)) {
    let replaced = false;
    return html.replace(regex, () => {
      if (replaced) return "";
      replaced = true;
      return replacementTag;
    });
  }
  return html.replace("</head>", `  ${replacementTag}\n  </head>`);
}

function replaceMetaByAttr(html, attrName, attrValue, content) {
  const escapedVal = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `<meta\\b(?=[^>]*\\b${attrName}\\s*=\\s*(?:"${escapedVal}"|'${escapedVal}'))[^>]*>`,
    "gi"
  );
  const tag = `<meta ${attrName}="${attrValue}" content="${escapeAttr(content)}" />`;
  return replaceOrInsertTag(html, pattern, tag);
}

function replaceCanonical(html, url) {
  const pattern =
    /<link\b(?=[^>]*\brel\s*=\s*(?:"canonical"|'canonical'))[^>]*>/gi;
  const tag = `<link rel="canonical" href="${escapeAttr(url)}" />`;
  return replaceOrInsertTag(html, pattern, tag);
}

function replaceTitle(html, title) {
  const pattern = /<title\b[^>]*>[\s\S]*?<\/title>/gi;
  const tag = `<title>${escapeHtmlText(title)}</title>`;
  return replaceOrInsertTag(html, pattern, tag);
}

function replaceRouteSchema(html, schemaObj, routePath) {
  const startIdx = html.indexOf(SCHEMA_START);
  const endIdx = html.indexOf(SCHEMA_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(
      `Missing ${SCHEMA_START} / ${SCHEMA_END} markers in dist/index.html.`
    );
  }

  const scriptId = routePath === "/" ? "website-schema" : "route-schema";
  const schemaScript = `<script type="application/ld+json" id="${scriptId}">${serializeJsonLd(schemaObj)}</script>`;
  const before = html.slice(0, startIdx);
  const after = html.slice(endIdx + SCHEMA_END.length);
  return `${before}${SCHEMA_START}\n    ${schemaScript}\n    ${SCHEMA_END}${after}`;
}

function resolveOutputPath(routePath, useTrailingSlash) {
  if (routePath === "/") {
    return BASE_HTML_PATH;
  }
  const cleanSlug = routePath.replace(/^\/+|\/+$/g, "");
  if (useTrailingSlash) {
    return path.join(DIST_DIR, cleanSlug, "index.html");
  }
  return path.join(DIST_DIR, `${cleanSlug}.html`);
}

function main() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    throw new Error(
      `Compiled ${BASE_HTML_PATH} not found. Run vite build first.`
    );
  }
  if (!fs.existsSync(ROUTES_JSON_PATH)) {
    throw new Error(`Missing ${ROUTES_JSON_PATH}.`);
  }
  if (!fs.existsSync(SITEMAP_PATH)) {
    throw new Error(`Missing ${SITEMAP_PATH}.`);
  }

  const sitemapXml = fs.readFileSync(SITEMAP_PATH, "utf8");
  const { paths: sitemapPaths, useTrailingSlash } =
    detectSitemapConvention(sitemapXml);

  const routes = JSON.parse(fs.readFileSync(ROUTES_JSON_PATH, "utf8"));
  if (!Array.isArray(routes) || routes.length === 0) {
    throw new Error("src/data/seo-routes.json must be a non-empty array.");
  }

  const routeMap = new Map();
  for (const route of routes) {
    validateSafePath(route.path);
    if (!route.title || !String(route.title).trim()) {
      throw new Error(`Empty title for route ${route.path}`);
    }
    if (!route.description || !String(route.description).trim()) {
      throw new Error(`Empty description for route ${route.path}`);
    }
    if (!route.schema || typeof route.schema !== "object") {
      throw new Error(`Missing schema object for route ${route.path}`);
    }
    if (routeMap.has(route.path)) {
      throw new Error(`Duplicate route path in seo-routes.json: ${route.path}`);
    }
    routeMap.set(route.path, route);
  }

  if (routeMap.size !== sitemapPaths.length) {
    throw new Error(
      `Route count mismatch: seo-routes.json has ${routeMap.size} routes while public/sitemap.xml has ${sitemapPaths.length}.`
    );
  }
  for (const sp of sitemapPaths) {
    if (!routeMap.has(sp)) {
      throw new Error(
        `Sitemap URL ${sp} is missing from src/data/seo-routes.json.`
      );
    }
  }

  let baseHtml = fs.readFileSync(BASE_HTML_PATH, "utf8");
  if (SITE_URL !== "https://sarkariformat.com") {
    baseHtml = baseHtml.replaceAll("https://sarkariformat.com", SITE_URL);
  }

  if (!baseHtml.includes(SCHEMA_START) || !baseHtml.includes(SCHEMA_END)) {
    throw new Error(
      `Missing ${SCHEMA_START} or ${SCHEMA_END} markers in compiled ${BASE_HTML_PATH}.`
    );
  }

  let renderedCount = 0;
  for (const route of routes) {
    const cleanSlug = route.path.replace(/^\/+|\/+$/g, "");
    const canonicalUrl =
      route.path === "/"
        ? `${SITE_URL}/`
        : useTrailingSlash
          ? `${SITE_URL}/${cleanSlug}/`
          : `${SITE_URL}/${cleanSlug}`;

    let html = baseHtml;
    html = replaceTitle(html, route.title);
    html = replaceMetaByAttr(html, "name", "description", route.description);
    html = replaceCanonical(html, canonicalUrl);
    html = replaceMetaByAttr(html, "property", "og:title", route.title);
    html = replaceMetaByAttr(
      html,
      "property",
      "og:description",
      route.description
    );
    html = replaceMetaByAttr(html, "property", "og:url", canonicalUrl);
    html = replaceMetaByAttr(html, "name", "twitter:title", route.title);
    html = replaceMetaByAttr(
      html,
      "name",
      "twitter:description",
      route.description
    );

    if (route.ogImage) {
      const imgPath = route.ogImage.startsWith("/")
        ? route.ogImage
        : `/${route.ogImage}`;
      const imgUrl = `${SITE_URL}${imgPath}`;
      html = replaceMetaByAttr(html, "property", "og:image", imgUrl);
      html = replaceMetaByAttr(html, "property", "og:image:secure_url", imgUrl);
      html = replaceMetaByAttr(html, "name", "twitter:image", imgUrl);
    }

    const schemaPayload =
      SITE_URL !== "https://sarkariformat.com"
        ? JSON.parse(
            JSON.stringify(route.schema).replaceAll(
              "https://sarkariformat.com",
              SITE_URL
            )
          )
        : route.schema;

    html = replaceRouteSchema(html, schemaPayload, route.path);

    const outFile = resolveOutputPath(route.path, useTrailingSlash);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, html, "utf8");
    renderedCount += 1;
  }

  // Stamp dist/sw.js cache version on every build
  const swDistPath = path.join(DIST_DIR, "sw.js");
  if (fs.existsSync(swDistPath)) {
    const buildTimestamp = String(Date.now());
    const swRaw = fs.readFileSync(swDistPath, "utf8");
    fs.writeFileSync(
      swDistPath,
      swRaw.replaceAll("__BUILD_TIMESTAMP__", buildTimestamp),
      "utf8"
    );
  }

  console.log(
    `Pre-rendered metadata HTML for ${renderedCount} routes (useTrailingSlash=${useTrailingSlash}).`
  );
}

main();
