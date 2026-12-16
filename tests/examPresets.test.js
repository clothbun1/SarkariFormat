import { describe, expect, it } from "vitest";
import {
  EXAM_PRESETS,
  SEO_TOOL_LANDINGS,
  resolveCanonicalSlug,
} from "../src/data/examPresets.js";
import { buildExamFaqs } from "../src/utils/examSeoContent.js";

describe("examPresets integrity", () => {
  it("contains unique preset IDs and canonical slugs with valid dimensions & KB windows", () => {
    const ids = new Set();
    const slugs = new Set();

    expect(EXAM_PRESETS.length).toBeGreaterThanOrEqual(80);

    for (const p of EXAM_PRESETS) {
      expect(p.id).toBeTruthy();
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);

      expect(p.slug).toBeTruthy();
      expect(slugs.has(p.slug)).toBe(false);
      slugs.add(p.slug);

      expect(p.widthPx).toBeGreaterThan(0);
      expect(p.heightPx).toBeGreaterThan(0);
      expect(p.dpi).toBeGreaterThan(0);
      expect(p.minKB).toBeGreaterThanOrEqual(0);
      expect(p.maxKB).toBeGreaterThanOrEqual(p.minKB);
      expect(p.targetKB).toBeGreaterThanOrEqual(p.minKB);
      expect(p.targetKB).toBeLessThanOrEqual(p.maxKB);
    }
  });

  it("keeps MPSC uploaded filenames strictly <= 10 characters", () => {
    const mpsc = EXAM_PRESETS.filter((p) => p.id.startsWith("mpsc-"));
    expect(mpsc.length).toBeGreaterThanOrEqual(2);
    for (const p of mpsc) {
      expect(p.autoFilename.length).toBeLessThanOrEqual(10);
    }
  });

  it("canonicalizes legacy NEET alias slug to nta-neet-postcard-photo-resizer", () => {
    expect(resolveCanonicalSlug("neet-postcard-photo-resizer")).toBe(
      "nta-neet-postcard-photo-resizer"
    );
  });

  it("keeps SEO_TOOL_LANDINGS slugs distinct from EXAM_PRESETS slugs", () => {
    const presetSlugs = new Set(EXAM_PRESETS.map((p) => p.slug));
    for (const tool of SEO_TOOL_LANDINGS) {
      expect(tool.slug).toBeTruthy();
      expect(presetSlugs.has(tool.slug)).toBe(false);
    }
  });

  it("generates 4 exam-specific FAQ items via buildExamFaqs", () => {
    const sample = EXAM_PRESETS.find((p) => p.id === "dsssb-postcard-photo");
    const faqs = buildExamFaqs(sample);
    expect(faqs).toHaveLength(4);
    expect(faqs[0].a).toContain("480 × 672");
    expect(faqs[0].a).toContain("5×7");
  });
});
