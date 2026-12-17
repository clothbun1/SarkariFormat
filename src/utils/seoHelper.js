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

export function buildSoftwareApplicationSchema({ name, url, description }) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web, Android, iOS, Windows, macOS",
    url,
    description,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    featureList: [
      "100% client-side browser processing with zero server uploads",
      "Official pixel dimension and DPI scaling",
      "Signature and thumb background paper whitening",
      "Exact KB file size compression",
    ],
  };
}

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
    "SarkariFormat (Sarkari Format) — Photo, Signature & PDF Resizer for Govt Exams";
  const description =
    "SarkariFormat (Sarkari Format) is a free browser tool to resize photos, signatures, and PDFs for Indian govt exams like UPSC, SSC, BPSC, NTA, and GATE.";
  const canonicalUrl = `${CANONICAL_ORIGIN}/`;
  const imageUrl = resolveImageUrl("/og-image.png");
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

  upsertJsonLd("software-schema", null);
  upsertJsonLd("route-schema", null);
  upsertJsonLd("website-schema", {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "SarkariFormat",
    alternateName: ["Sarkari Format", "sarkariformat.com"],
    url: canonicalUrl,
  });

  upsertJsonLd("sarkariformat-schema-faq", null);
  if (faqs.length > 0) {
    upsertJsonLd("faq-schema", {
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
    upsertJsonLd("faq-schema", null);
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
  const cleanPath = String(pathname || "/")
    .trim()
    .replace(/^\/+|\/+$/g, "");
  const canonicalUrl = cleanPath
    ? `${CANONICAL_ORIGIN}/${cleanPath}/`
    : `${CANONICAL_ORIGIN}/`;
  const imageUrl = resolveImageUrl(imagePath);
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

  upsertJsonLd("website-schema", null);
  upsertJsonLd("software-schema", null);
  const isLegalPage = cleanPath === "privacy" || cleanPath === "terms";
  const isDirectoryPage = cleanPath === "all-exams";
  upsertJsonLd(
    "route-schema",
    isLegalPage
      ? {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          url: canonicalUrl,
        }
      : isDirectoryPage
        ? {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: title,
            url: canonicalUrl,
          }
      : {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: title.split(" | ")[0],
          url: canonicalUrl,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "All",
        }
  );

  upsertJsonLd("sarkariformat-schema-faq", null);
  if (faqs.length > 0) {
    upsertJsonLd("faq-schema", {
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
    upsertJsonLd("faq-schema", null);
  }
}

export function applyLandingPageSeo({
  title,
  description,
  slug,
  faqs = [],
  schema = null,
  imagePath = "/og-image.png",
  imageAlt,
}) {
  const cleanSlug = String(slug || "").trim().replace(/^\/+|\/+$/g, "");
  const canonicalUrl = cleanSlug
    ? `${CANONICAL_ORIGIN}/${cleanSlug}/`
    : `${CANONICAL_ORIGIN}/`;
  const imageUrl = resolveImageUrl(imagePath);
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

  upsertJsonLd("website-schema", null);
  upsertJsonLd("software-schema", null);
  upsertJsonLd(
    "route-schema",
    schema || {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: title.split(" | ")[0],
      url: canonicalUrl,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "All",
    }
  );

  upsertJsonLd("sarkariformat-schema-faq", null);
  if (faqs.length > 0) {
    upsertJsonLd("faq-schema", {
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
    upsertJsonLd("faq-schema", null);
  }
}
