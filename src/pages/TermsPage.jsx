import { useEffect } from "react";
import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { applySectionSeo } from "../utils/seoHelper";

export default function TermsPage() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: "Terms of Service — SarkariFormat",
      description:
        "Terms of Service and official examination disclaimer for using SarkariFormat browser-based photo, signature, and PDF utilities.",
      pathname: "/terms/",
      faqs: [],
    });
  }, []);

  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      <header className="space-y-2 border-b border-slate-200 pb-4">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-700">
          <FileText className="h-3.5 w-3.5 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
          <span>Usage Terms &amp; Disclaimer</span>
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          Terms of Service
        </h1>
        <p className="text-xs font-medium text-slate-600">
          Last Updated: December 2026
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700">
        <h2 className="text-base font-bold text-slate-900">
          1. No Government Affiliation
        </h2>
        <p>
          SarkariFormat is an independent formatting utility created for exam
          candidates. We are not affiliated with, endorsed by, or connected to
          UPSC, SSC, BPSC, DSSSB, IBPS, NTA, RRB, or any central or state
          government examination board.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700">
        <h2 className="text-base font-bold text-slate-900">
          2. Verify Official Notification Rules
        </h2>
        <p>
          Exam commissions periodically update pixel dimensions, file size
          ceilings, live-webcam rules, and handwritten declaration formats. You
          are responsible for checking your active official examination
          notification and visually reviewing every downloaded image or PDF
          before final portal submission.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700">
        <h2 className="text-base font-bold text-slate-900">
          3. As-Is Utility &amp; Acceptable Use
        </h2>
        <p>
          SarkariFormat is provided free of charge on an &ldquo;as-is&rdquo;
          basis without warranties of any kind. Do not attempt to abuse,
          automate spam against, or disrupt the site&apos;s optional alert
          endpoint or hosting infrastructure.
        </p>
      </section>

      <footer className="border-t border-slate-200 pt-4 text-xs">
        <Link to="/" className="font-semibold text-indigo-700 hover:underline">
          ← Back to SarkariFormat Tools
        </Link>
      </footer>
    </article>
  );
}
