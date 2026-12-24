import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { applySectionSeo } from "../utils/seoHelper";

export default function PrivacyPolicyPage() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
    applySectionSeo({
      title: "Privacy Policy — SarkariFormat",
      description:
        "Learn how SarkariFormat processes exam photos, signatures, and PDFs 100% locally in your browser with zero server uploads.",
      pathname: "/privacy/",
      faqs: [],
    });
  }, []);

  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      <header className="space-y-2 border-b border-slate-200 pb-4">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-700">
          <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" strokeWidth={1.5} aria-hidden="true" />
          <span>Client-Side Privacy First</span>
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          Privacy Policy
        </h1>
        <p className="text-xs font-medium text-slate-600">
          Last Updated: December 2026
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700">
        <h2 className="text-base font-bold text-slate-900">
          1. Local Document Processing (Zero Server Uploads)
        </h2>
        <p>
          All photograph cropping, signature background whitening, thumb
          impression cleaning, DPI scaling, PDF compression, and e-Aadhaar /
          e-PAN decryption run 100% locally inside your web browser using HTML5
          Canvas and client-side JavaScript libraries. Your images, PDFs, and
          PDF passwords never leave your device and are never transmitted to or
          stored on any server.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700">
        <h2 className="text-base font-bold text-slate-900">
          2. Optional Exam Alert Subscriptions
        </h2>
        <p>
          If you voluntarily submit your email address and exam preference via
          the optional Exam Alerts bar, that email and selected exam category
          are sent to our notification script solely to send exam deadline or
          upload-guideline updates. You may request deletion or unsubscribe at
          any time by replying to an alert email.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700">
        <h2 className="text-base font-bold text-slate-900">
          3. Browser Storage (localStorage &amp; sessionStorage)
        </h2>
        <p>
          SarkariFormat stores only lightweight preferences locally on your
          device: your selected UI language (English/Hindi), checked items in the
          Exam Checklist, and newsletter subscription dismissal state. Clearing
          your browser site data removes all locally saved preferences
          immediately.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700">
        <h2 className="text-base font-bold text-slate-900">
          4. Camera Access
        </h2>
        <p>
          When you click &ldquo;Take Photo with Guide&rdquo;, your browser asks
          for camera permission. Video frames stay strictly in memory on your
          device and all camera tracks stop immediately after capturing a photo
          or closing the modal.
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
