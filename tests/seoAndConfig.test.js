import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MONETIZATION_CONFIG, MOCK_TEST_CONFIG } from "../src/config/monetization.js";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Production config, SEO trailing-slash alignment, & security headers", () => {
  it("configures wrangler.json with force-trailing-slash matching canonicals & sitemap", () => {
    const wrangler = JSON.parse(
      fs.readFileSync(path.join(ROOT, "wrangler.json"), "utf8")
    );
    expect(wrangler.assets?.html_handling).toBe("force-trailing-slash");
    expect(wrangler.assets?.not_found_handling).toBe("single-page-application");
  });

  it("disables unconfigured monetization placeholders in production config", () => {
    expect(MONETIZATION_CONFIG.ENABLE_ADSENSE).toBe(false);
    expect(MONETIZATION_CONFIG.ADSENSE_CLIENT_ID).not.toContain("XXXX");
    expect(MONETIZATION_CONFIG.ENABLE_SPONSOR_BANNER).toBe(false);
    expect(MOCK_TEST_CONFIG.enabled).toBe(false);
  });

  it("enforces HTTP security headers & CSP in public/_headers and vercel.json, with no inline onload in index.html", () => {
    const headersFile = fs.readFileSync(path.join(ROOT, "public", "_headers"), "utf8");
    expect(headersFile).toContain("X-Frame-Options: DENY");
    expect(headersFile).toContain("X-Content-Type-Options: nosniff");
    expect(headersFile).toContain("Content-Security-Policy:");
    expect(headersFile).toContain("Permissions-Policy:");

    const vercel = JSON.parse(
      fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8")
    );
    expect(Array.isArray(vercel.headers)).toBe(true);
    const headerKeys = vercel.headers[0].headers.map((h) => h.key);
    expect(headerKeys).toContain("Content-Security-Policy");
    expect(headerKeys).toContain("X-Frame-Options");

    const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    expect(indexHtml).not.toMatch(/\bonload\s*=/i);
    expect(indexHtml).toContain('<link rel="canonical" href="https://sarkariformat.com/" />');
    expect(indexHtml).toContain("SarkariFormat (Sarkari Format)");

    const websiteMatch = indexHtml.match(
      /<script type="application\/ld\+json" id="website-schema">([\s\S]*?)<\/script>/
    );
    expect(websiteMatch).toBeTruthy();
    const websiteJson = JSON.parse(websiteMatch[1]);
    expect(websiteJson["@type"]).toBe("WebSite");
    expect(websiteJson.name).toBe("SarkariFormat");
    expect(websiteJson.alternateName).toContain("Sarkari Format");
    expect(websiteJson.url).toBe("https://sarkariformat.com/");
  });

  it("ensures every <loc> in public/sitemap.xml ends with a trailing slash and excludes duplicate NEET alias", () => {
    const xml = fs.readFileSync(path.join(ROOT, "public", "sitemap.xml"), "utf8");
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThanOrEqual(90);
    for (const url of locs) {
      expect(url.endsWith("/")).toBe(true);
      expect(url.replace("https://", "")).not.toContain("//");
    }
    expect(locs).toContain("https://sarkariformat.com/");
    expect(locs).toContain("https://sarkariformat.com/privacy/");
    expect(locs).toContain("https://sarkariformat.com/terms/");
    expect(locs).not.toContain("https://sarkariformat.com/neet-postcard-photo-resizer/");
  });
});
