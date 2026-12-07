import { Suspense, lazy, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  Home,
  Lock,
  ShieldAlert,
} from "lucide-react";
import {
  findSeoLandingBySlug,
  resolveCanonicalSlug,
} from "../data/examPresets";
import { buildLandingSeoContent } from "../utils/examSeoContent";
import { applyLandingPageSeo } from "../utils/seoHelper";
import PhotoSignatureResizer from "../components/PhotoSignatureResizer";

const BpscKitTab = lazy(() => import("../components/BpscKitTab"));
const CompressPdfTool = lazy(() => import("../components/pdf/CompressPdfTool"));
const UnlockPdfTool = lazy(() => import("../components/pdf/UnlockPdfTool"));

function LazyToolFallback() {
  return (
    <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-xs font-medium text-slate-500">
      Loading tool...
    </div>
  );
}

const POPULAR_LINKS = [
  { label: "SSC Signature Resizer", slug: "ssc-signature-resizer" },
  { label: "UPSC Photo Resizer", slug: "upsc-photo-resizer" },
  { label: "BPSC 100 KB PDF Compressor", slug: "bpsc-100kb-pdf-compressor" },
  { label: "NEET Postcard Photo (4×6\")", slug: "neet-postcard-photo-resizer" },
  { label: "RPSC Photo Resizer (50–100 KB)", slug: "rpsc-photo-resizer" },
  { label: "UPSSSC PET Hindi Signature", slug: "upsssc-pet-hindi-signature" },
];

export default function ExamLandingPage({ onOpenHindiHelper }) {
  const { slug } = useParams();
  const canonicalSlug = useMemo(() => resolveCanonicalSlug(slug), [slug]);
  const pageContent = useMemo(
    () => buildLandingSeoContent(canonicalSlug),
    [canonicalSlug]
  );

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!pageContent) {
      applyLandingPageSeo({
        title: "Exam Tool Not Found | SarkariFormat",
        description:
          "Browse all official Indian government exam photo, signature, and PDF formatting utilities on SarkariFormat.",
        slug: slug || "",
        faqs: [],
        imagePath: "/og-image.png",
        imageAlt:
          "SarkariFormat — Online Photo, Signature & 100KB PDF Formatter for Govt Exams",
      });
      return;
    }

    applyLandingPageSeo({
      title: pageContent.metaTitle,
      description: pageContent.metaDescription,
      slug: canonicalSlug,
      faqs: pageContent.faqs,
      imagePath: pageContent.ogImagePath,
      imageAlt: pageContent.ogImageAlt,
    });
  }, [pageContent, canonicalSlug, slug]);

  if (!pageContent) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <h1 className="text-xl font-bold text-slate-900">
          Exam Tool Page Not Found
        </h1>
        <p className="mx-auto mt-2 max-w-md text-xs text-slate-600 sm:text-sm">
          We couldn&apos;t find a preset matching{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
            /{slug}
          </code>
          . Explore our full tool suite or jump directly to a popular exam
          below:
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to All Tools</span>
          </Link>
          {POPULAR_LINKS.map((item) => (
            <Link
              key={item.slug}
              to={`/${item.slug}`}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-900 hover:text-blue-900"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Above the Fold: Breadcrumb + H1 + Immediate Interactive Tool */}
      <div className="space-y-4">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1 font-semibold text-blue-900 hover:underline"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Home (SarkariFormat)</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>{pageContent.category}</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="font-semibold text-slate-800">
            {pageContent.exam} {pageContent.docType}
          </span>
        </nav>

        <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-block rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200">
                {pageContent.category} • Official Preset Locked
              </span>
              <h1 className="mt-2 font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {pageContent.h1}
              </h1>
            </div>
            <Link
              to="/"
              className="inline-flex w-fit shrink-0 items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <span>All Exams</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Mounted Pre-Configured Tool */}
        {pageContent.kind === "preset" && (
          <PhotoSignatureResizer
            activeSpec={pageContent.preset}
            onOpenHindiHelper={onOpenHindiHelper}
          />
        )}

        {pageContent.kind === "bpsc-kit" && (
          <Suspense fallback={<LazyToolFallback />}>
            <BpscKitTab onOpenHindiHelper={onOpenHindiHelper} />
          </Suspense>
        )}

        {pageContent.kind === "pdf-compress" && (
          <section className="space-y-4 rounded-3xl border border-slate-200/70 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span className="font-display text-sm font-bold text-slate-900">
                  {pageContent.exam} — {pageContent.docType} Compressor
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-[11px] font-semibold text-emerald-700">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>100% Private in Browser</span>
              </span>
            </div>
            <Suspense fallback={<LazyToolFallback />}>
              <CompressPdfTool initialPresetId={pageContent.tool.pdfPresetId} />
            </Suspense>
          </section>
        )}

        {pageContent.kind === "pdf-unlock" && (
          <section className="space-y-4 rounded-3xl border border-slate-200/70 bg-white p-5 shadow-xs sm:p-6">
            <Suspense fallback={<LazyToolFallback />}>
              <UnlockPdfTool />
            </Suspense>
          </section>
        )}
      </div>

      {/* Below the Fold: Official Specification Card */}
      <section
        aria-labelledby="official-specs-heading"
        className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-xs sm:p-6"
      >
        <h2
          id="official-specs-heading"
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          Official {pageContent.exam} {pageContent.docType} Specifications
        </h2>

        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-[11px] font-semibold text-slate-500">
              Pixel Dimensions
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              {pageContent.dimensionsLabel}
            </dd>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-[11px] font-semibold text-slate-500">
              Physical Size (cm)
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              {pageContent.cmLabel}
            </dd>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-[11px] font-semibold text-slate-500">
              Resolution / Format
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              {pageContent.dpi} DPI • {pageContent.format}
            </dd>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-[11px] font-semibold text-slate-500">
              File Size (Min / Max)
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-blue-900">
              {pageContent.minKB}–{pageContent.maxKB} KB (Target ~{pageContent.targetKB} KB)
            </dd>
          </div>
        </dl>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
          <div>
            <span className="font-semibold text-slate-600">
              Output Filename:{" "}
            </span>
            <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-slate-900 ring-1 ring-slate-200">
              {pageContent.autoFilename}
            </code>
          </div>
          <a
            href={pageContent.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-blue-900 hover:underline"
          >
            <span>
              Official Portal: {pageContent.portalUrl.replace(/^https?:\/\//, "")}
            </span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Why Do Government Portals Reject Files? */}
      <section
        aria-labelledby="rejection-reasons-heading"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-amber-700" aria-hidden="true" />
          <h2
            id="rejection-reasons-heading"
            className="text-base font-bold text-slate-900 sm:text-lg"
          >
            Why Do Government Portals Reject {pageContent.exam} Uploads?
          </h2>
        </div>

        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            <strong className="block text-slate-900">
              1. Strict Minimum &amp; Maximum KB Bounds
            </strong>
            Portals reject files above {pageContent.maxKB} KB AND often reject
            files below {pageContent.minKB} KB. SarkariFormat targets ~
            {pageContent.targetKB} KB automatically so your upload lands safely
            in the middle.
          </li>
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            <strong className="block text-slate-900">
              2. Aspect Ratio &amp; Pixel Dimension Mismatches
            </strong>
            Stretching a mobile photo breaks portal validation. Our cropper
            locks exact {pageContent.dimensionsLabel} proportions before
            exporting.
          </li>
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            <strong className="block text-slate-900">
              3. Yellow Paper Shadows &amp; Block-Letter Signatures
            </strong>
            Dim phone scans and ruled lines can fail verification; use{" "}
            <strong>Clean White Background</strong> on signatures and avoid
            capital/block letters where prohibited.
          </li>
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            <strong className="block text-slate-900">
              4. Portal Naming, Live Webcam &amp; Password Rules
            </strong>
            {pageContent.preset?.livePhotoWarning ? (
              <span>{pageContent.preset.livePhotoWarning}</span>
            ) : (
              <span>
                Spaces in filenames or password-protected PDFs (like e-Aadhaar)
                cause upload errors. Always use{" "}
                <code className="font-mono font-semibold">
                  {pageContent.autoFilename}
                </code>
                .
              </span>
            )}
          </li>
        </ul>
      </section>

      {/* 3-Step How to Resize Guide */}
      <section
        aria-labelledby="how-to-resize-heading"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2
          id="how-to-resize-heading"
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          How to Prepare Your {pageContent.exam} {pageContent.docType} in 3
          Steps
        </h2>

        <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              step: "Step 1: Upload",
              desc: `Drop or select your ${pageContent.format} file directly inside the tool above. Files never leave your browser.`,
            },
            {
              step: "Step 2: Auto-Crop & Clean",
              desc: `Adjust zoom or rotation to match ${pageContent.dimensionsLabel}. Optionally clean paper shadows on signatures or enhance scanned PDFs.`,
            },
            {
              step: "Step 3: Instant Download",
              desc: `Verify the green ${pageContent.minKB}–${pageContent.maxKB} KB badge and download ${pageContent.autoFilename} ready for portal upload.`,
            },
          ].map((item) => (
            <li
              key={item.step}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.step}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Collapsible Exam-Specific FAQ Section */}
      <section
        aria-labelledby="landing-faq-heading"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <HelpCircle className="h-4 w-4 text-blue-900" aria-hidden="true" />
          <h2
            id="landing-faq-heading"
            className="text-base font-bold text-slate-900 sm:text-lg"
          >
            {pageContent.exam} Upload FAQs
          </h2>
        </div>

        <div className="mt-3 divide-y divide-slate-100">
          {pageContent.faqs.map((item) => (
            <details key={item.q} className="group py-3" open>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold text-slate-900 sm:text-sm">
                <span>{item.q}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Hub-and-Spoke Related Exam Tools */}
      {pageContent.relatedItems.length > 0 && (
        <section
          aria-labelledby="related-tools-heading"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="related-tools-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              Related {pageContent.exam} &amp; Exam Tools
            </h2>
            <Link
              to="/"
              className="text-xs font-semibold text-blue-900 hover:underline"
            >
              View All 85+ Tools →
            </Link>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {pageContent.relatedItems.map((rel) => (
              <Link
                key={rel.slug}
                to={`/${rel.slug}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 transition-colors hover:border-blue-900 hover:bg-blue-50/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {rel.title}
                  </p>
                  <p className="text-[11px] text-slate-500">{rel.sub}</p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-blue-900"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
