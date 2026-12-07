import { ChevronDown, HelpCircle } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export const HOMEPAGE_FAQS = [
  {
    q: "Do my photos, signatures, or Aadhaar PDFs ever leave my browser?",
    a: "No. SarkariFormat has no backend server. Every image crop, JPEG compression, PDF merge/split, and e-Aadhaar unlock runs 100% locally inside your browser using HTML5 Canvas, pdfjs-dist, and pdf-lib.",
    qHi: "क्या मेरी फोटो, हस्ताक्षर या आधार PDF कभी मेरे ब्राउज़र से बाहर जाती हैं?",
    aHi: "नहीं। SarkariFormat का कोई सर्वर नहीं है। हर इमेज क्रॉप, JPEG कम्प्रेशन और e-Aadhaar अनलॉक 100% आपके अपने डिवाइस के ब्राउज़र में होता है।",
  },
  {
    q: "Why do RPSC, RRB, and IBPS reject photos or signatures that are too small?",
    a: "Several Indian exam portals enforce a strict minimum KB floor (e.g., 50 KB minimum for RPSC Photo and 30 KB minimum for RRB Signature). SarkariFormat targets the midpoint KB and safely pads JPEG metadata when needed so files never fall below the minimum floor.",
    qHi: "RPSC, RRB और IBPS कम KB वाली फोटो या हस्ताक्षर क्यों रिजेक्ट करते हैं?",
    aHi: "कई सरकारी पोर्टल कम से कम KB सीमा लागू करते हैं (जैसे RRB हस्ताक्षर के लिए न्यूनतम 30 KB)। SarkariFormat फाइल को हमेशा सुरक्षित रेंज के भीतर रखता है।",
  },
  {
    q: "Why are MPSC files named mpsc_p.jpg and mpsc_s.jpg automatically?",
    a: "The MPSC application portal strictly rejects uploaded filenames longer than 10 characters. SarkariFormat auto-applies portal-compliant filenames so your upload passes on the first try.",
    qHi: "MPSC की फ़ाइलों का नाम अपने आप mpsc_p.jpg और mpsc_s.jpg क्यों रखा जाता है?",
    aHi: "MPSC पोर्टल 10 अक्षरों से लंबे नाम वाली फ़ाइलों को अस्वीकार कर देता है। पहले ही प्रयास में अपलोड सफल होने के लिए नाम स्वतः सेट हो जाता है।",
  },
  {
    q: "How does Unlock PDF remove passwords from e-Aadhaar or e-PAN?",
    a: "After you enter your known password (such as SONU1998 for e-Aadhaar), SarkariFormat decrypts the pages locally in memory and rebuilds a clean, password-free PDF you can upload directly to exam portals.",
    qHi: "Unlock PDF टूल e-Aadhaar या e-PAN का पासवर्ड कैसे हटाता है?",
    aHi: "आपका ज्ञात पासवर्ड दर्ज करने के बाद SarkariFormat ब्राउज़र की मेमोरी में बिना पासवर्ड की साफ़ PDF बना देता है।",
  },
];

export default function FaqSection() {
  const { lang, t } = useLanguage();

  return (
    <section
      aria-labelledby="faq-heading"
      className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3.5">
        <HelpCircle className="h-4 w-4 text-indigo-600" aria-hidden="true" />
        <h2
          id="faq-heading"
          className="font-display text-base font-bold text-slate-900 sm:text-lg"
        >
          {t.faqsTitle}
        </h2>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {HOMEPAGE_FAQS.map((item) => (
          <details
            key={item.q}
            open
            className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold text-slate-900 sm:text-sm">
              <span>{lang === "hi" ? item.qHi : item.q}</span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {lang === "hi" ? item.aHi : item.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
