import { HelpCircle } from "lucide-react";

const FAQS = [
  {
    q: "Do my photos, signatures, or Aadhaar PDFs ever leave my browser?",
    a: "No. SarkariFormat has no backend server. Every image crop, JPEG compression, PDF merge/split, and e-Aadhaar unlock runs 100% locally inside your browser using HTML5 Canvas, pdfjs-dist, and pdf-lib.",
  },
  {
    q: "Why do RPSC, RRB, and IBPS reject photos or signatures that are too small?",
    a: "Several Indian exam portals enforce a strict minimum KB floor (e.g., 50 KB minimum for RPSC Photo and 30 KB minimum for RRB Signature). SarkariFormat targets the midpoint KB and safely pads JPEG metadata when needed so files never fall below the minimum floor.",
  },
  {
    q: "Why are MPSC files named mpsc_p.jpg and mpsc_s.jpg automatically?",
    a: "The MPSC application portal strictly rejects uploaded filenames longer than 10 characters. SarkariFormat auto-applies portal-compliant filenames so your upload passes on the first try.",
  },
  {
    q: "How does Unlock PDF remove passwords from e-Aadhaar or e-PAN?",
    a: "After you enter your known password (such as SONU1998 for e-Aadhaar), SarkariFormat decrypts the pages locally in memory and rebuilds a clean, password-free PDF you can upload directly to exam portals.",
  },
];

export default function FaqSection() {
  return (
    <section
      aria-labelledby="faq-heading"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <HelpCircle className="h-4 w-4 text-blue-900" aria-hidden="true" />
        <h2
          id="faq-heading"
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          Frequently Asked Questions
        </h2>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
          >
            <dt className="text-xs font-bold text-slate-900 sm:text-sm">
              {item.q}
            </dt>
            <dd className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {item.a}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
