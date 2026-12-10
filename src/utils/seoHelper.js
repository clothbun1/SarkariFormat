/**
 * Dynamic <head> meta tag, Open Graph, Twitter Card & JSON-LD Structured Data helper for SarkariFormat SEO pages.
 */

import { SITE_URL } from "../config/monetization.js";

const CANONICAL_ORIGIN = (SITE_URL || "https://sarkariformat.com").replace(
  /\/+$/,
  ""
);
const RUNTIME_ORIGIN =
  typeof window !== "undefined" ? window.location.origin : CANONICAL_ORIGIN;

export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";

function upsertMeta(attrName, attrValue, content) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href) {
  let el = document.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function upsertJsonLd(id, payload) {
  const existing = document.getElementById(id);
  if (!payload) {
    if (existing) existing.remove();
    return;
  }
  let script = existing;
  if (!script) {
    script = document.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

function resolveImageUrl(imagePath) {
  const normalized =
    imagePath && imagePath.startsWith("/")
      ? imagePath
      : `/${imagePath || "og-image.png"}`;
  return `${RUNTIME_ORIGIN}${normalized}`;
}

function resolveCanonicalImageUrl(imagePath) {
  const normalized =
    imagePath && imagePath.startsWith("/")
      ? imagePath
      : `/${imagePath || "og-image.png"}`;
  return `${CANONICAL_ORIGIN}${normalized}`;
}

function applySocialMeta({ title, description, url, imageUrl, imageAlt }) {
  upsertMeta("property", "og:type", "website");
  upsertMeta("property", "og:site_name", "SarkariFormat");
  upsertMeta("property", "og:locale", "en_IN");
  upsertMeta("property", "og:title", title);
  upsertMeta("property", "og:description", description);
  upsertMeta("property", "og:url", url);
  upsertMeta("property", "og:image", imageUrl);
  upsertMeta("property", "og:image:secure_url", imageUrl);
  upsertMeta("property", "og:image:type", "image/png");
  upsertMeta("property", "og:image:width", OG_IMAGE_WIDTH);
  upsertMeta("property", "og:image:height", OG_IMAGE_HEIGHT);
  upsertMeta("property", "og:image:alt", imageAlt);

  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", title);
  upsertMeta("name", "twitter:description", description);
  upsertMeta("name", "twitter:image", imageUrl);
  upsertMeta("name", "twitter:image:alt", imageAlt);
}

export function applyHomepageSeo(faqs = []) {
  const title =
    "SarkariFormat — Online Photo, Signature & 100KB PDF Formatter for Govt Exams";
  const description =
    "Resize photos, signatures, and compress PDFs to exact official exam specifications for SSC, UPSC, BPSC, RRB, and State PCS. 100% private in-browser tool.";
  const canonicalUrl = `${CANONICAL_ORIGIN}/`;
  const imageUrl = resolveImageUrl("/og-image.png");
  const canonicalImageUrl = resolveCanonicalImageUrl("/og-image.png");
  const imageAlt =
    "SarkariFormat — 100% client-side official exam document formatter for SSC, UPSC, BPSC, RRB, IBPS & NTA portals.";

  document.title = title;
  upsertMeta("name", "description", description);
  upsertCanonical(canonicalUrl);
  applySocialMeta({
    title,
    description,
    url: canonicalUrl,
    imageUrl,
    imageAlt,
  });

  upsertJsonLd("sarkariformat-schema-software", {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "SarkariFormat",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript & HTML5 Canvas",
    image: canonicalImageUrl,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    description,
    url: CANONICAL_ORIGIN,
  });

  if (faqs.length > 0) {
    upsertJsonLd("sarkariformat-schema-faq", {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    });
  } else {
    upsertJsonLd("sarkariformat-schema-faq", null);
  }
}

export function applySectionSeo({
  title,
  description,
  pathname = "/",
  imagePath = "/og-image.png",
  imageAlt,
  faqs = [],
}) {
  const cleanPath = String(pathname || "/").trim().replace(/\/+$/, "");
  const normalizedPath = !cleanPath
    ? "/"
    : cleanPath.startsWith("/")
      ? cleanPath
      : `/${cleanPath}`;
  const canonicalUrl = `${CANONICAL_ORIGIN}${normalizedPath}`;
  const imageUrl = resolveImageUrl(imagePath);
  const canonicalImageUrl = resolveCanonicalImageUrl(imagePath);
  const resolvedAlt =
    imageAlt ||
    `${title.split(" | ")[0]} — Official Indian Exam Document Formatter on SarkariFormat`;

  document.title = title;
  upsertMeta("name", "description", description);
  upsertCanonical(canonicalUrl);
  applySocialMeta({
    title,
    description,
    url: canonicalUrl,
    imageUrl,
    imageAlt: resolvedAlt,
  });

  upsertJsonLd("sarkariformat-schema-software", {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "SarkariFormat",
    alternateName: title.split(" | ")[0],
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    image: canonicalImageUrl,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    description,
    url: CANONICAL_ORIGIN,
    mainEntityOfPage: canonicalUrl,
  });

  if (faqs.length > 0) {
    upsertJsonLd("sarkariformat-schema-faq", {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    });
  } else {
    upsertJsonLd("sarkariformat-schema-faq", null);
  }
}

export function applyLandingPageSeo({
  title,
  description,
  slug,
  faqs = [],
  imagePath = "/og-image.png",
  imageAlt,
}) {
  const cleanSlug = String(slug || "").trim().replace(/^\/+|\/+$/g, "");
  const canonicalUrl = cleanSlug
    ? `${CANONICAL_ORIGIN}/${cleanSlug}`
    : `${CANONICAL_ORIGIN}/`;
  const imageUrl = resolveImageUrl(imagePath);
  const canonicalImageUrl = resolveCanonicalImageUrl(imagePath);
  const resolvedAlt =
    imageAlt ||
    `${title.split(" | ")[0]} — Exact pixel, DPI, and KB specs on SarkariFormat`;

  document.title = title;
  upsertMeta("name", "description", description);
  upsertCanonical(canonicalUrl);
  applySocialMeta({
    title,
    description,
    url: canonicalUrl,
    imageUrl,
    imageAlt: resolvedAlt,
  });

  upsertJsonLd("sarkariformat-schema-software", {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "SarkariFormat",
    alternateName: title.split(" | ")[0],
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    image: canonicalImageUrl,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    description,
    url: CANONICAL_ORIGIN,
    mainEntityOfPage: canonicalUrl,
  });

  if (faqs.length > 0) {
    upsertJsonLd("sarkariformat-schema-faq", {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    });
  } else {
    upsertJsonLd("sarkariformat-schema-faq", null);
  }
}
