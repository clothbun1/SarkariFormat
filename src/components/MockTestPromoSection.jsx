import { BookOpenCheck, Sparkles } from "lucide-react";
import { MOCK_TEST_CONFIG } from "../config/monetization";

export default function MockTestPromoSection() {
  if (!MOCK_TEST_CONFIG?.enabled) {
    return null;
  }

  return (
    <section
      aria-labelledby="mock-test-promo-heading"
      className="rounded-2xl border border-rose-200 bg-gradient-to-br from-white via-rose-50/60 to-pink-50/40 p-4 shadow-xs sm:p-6 print:hidden"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{MOCK_TEST_CONFIG.badge}</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-600">
              Recommended Exam Practice
            </span>
          </div>

          <h2
            id="mock-test-promo-heading"
            className="text-base font-bold text-slate-900 sm:text-lg"
          >
            {MOCK_TEST_CONFIG.title}
          </h2>

          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            {MOCK_TEST_CONFIG.description}
          </p>

          {Array.isArray(MOCK_TEST_CONFIG.examTags) &&
            MOCK_TEST_CONFIG.examTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {MOCK_TEST_CONFIG.examTags.map((tag) => (
                  <a
                    key={tag}
                    href={MOCK_TEST_CONFIG.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition-colors hover:border-rose-500 hover:bg-rose-50"
                  >
                    {tag}
                  </a>
                ))}
              </div>
            )}
        </div>

        <div className="shrink-0">
          <a
            href={MOCK_TEST_CONFIG.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-xs font-bold text-white shadow-sm shadow-rose-200/50 transition-colors hover:bg-rose-700 sm:w-auto sm:text-sm"
          >
            <BookOpenCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{MOCK_TEST_CONFIG.ctaText}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
