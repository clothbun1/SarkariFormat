import { useState } from "react";
import { BellRing, CheckCircle2, Mail } from "lucide-react";
import { MONETIZATION_CONFIG } from "../config/monetization.js";

const SUBSCRIBED_KEY = "sarkariformat_subscribed";
const LEGACY_SUBSCRIBED_KEY = "formready_subscribed";

const EXAM_OPTIONS = ["SSC", "UPSC", "BPSC", "Banking", "Police", "Other"];

export default function EmailSignupBar() {
  const [hiddenForReturningUser] = useState(() => {
    try {
      return (
        localStorage.getItem(SUBSCRIBED_KEY) === "true" ||
        localStorage.getItem(LEGACY_SUBSCRIBED_KEY) === "true"
      );
    } catch {
      return false;
    }
  });
  const [justSubscribed, setJustSubscribed] = useState(false);
  const [email, setEmail] = useState("");
  const [exam, setExam] = useState("SSC");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Hide cleanly if user was already subscribed before this page load
  if (hiddenForReturningUser) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (MONETIZATION_CONFIG.EMAIL_WEBHOOK_URL) {
        await fetch(MONETIZATION_CONFIG.EMAIL_WEBHOOK_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            email: trimmed,
            exam,
            timestamp: new Date().toISOString(),
            source: window.location.pathname,
          }),
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

      try {
        localStorage.setItem(SUBSCRIBED_KEY, "true");
      } catch {
        // Ignore storage errors
      }
      setEmail("");
      setExam("SSC");
      setJustSubscribed(true);
    } catch {
      setError("Could not submit right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (justSubscribed) {
    return (
      <section
        aria-label="Exam alerts subscription status"
        className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3.5 sm:px-5"
      >
        <div className="flex items-center gap-2.5 text-xs font-semibold text-emerald-900 sm:text-sm">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <span>Subscribed! You&apos;re on the list.</span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="email-signup-heading"
      className="rounded-2xl border border-rose-100 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
            <BellRing className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="email-signup-heading"
              className="text-sm font-bold text-slate-900"
            >
              Never miss a form deadline — Get free Exam Alerts &amp;
              Official Upload Rule Updates (SSC, UPSC, State PCS).
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Only official portal rule changes and application deadline alerts.
              No spam.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0"
        >
          <div className="relative flex-1 sm:w-56">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-600"
              aria-hidden="true"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              aria-label="Email address for exam alerts"
              className="w-full rounded-xl border border-rose-200 bg-rose-50/40 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-600 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={exam}
            onChange={(e) => setExam(e.target.value)}
            aria-label="Primary Exam"
            className="rounded-xl border border-rose-200 bg-rose-50/40 px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:outline-none sm:text-sm"
          >
            {EXAM_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                Primary Exam: {opt}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={isSubmitting}
            className="shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs shadow-rose-200/50 transition-colors hover:bg-rose-700 disabled:opacity-50 sm:text-sm"
          >
            {isSubmitting ? "Saving..." : "Subscribe Free"}
          </button>
        </form>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
