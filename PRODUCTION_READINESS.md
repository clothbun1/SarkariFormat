# Production Readiness Audit — SarkariFormat (`exam-form-tools`)

**Audit Date:** 2026-12-16  
**Audited Commit:** `5c949d9` (`main`)  
**Architecture Summary:** 100% client-side Vite + React 19 static SPA (`dist/`), deployed via Cloudflare Workers Static Assets (`wrangler.json`) or Vercel (`vercel.json`), with offline PWA Service Worker (`public/sw.js`), HTML5 Canvas image processing, and in-browser PDF processing (`pdfjs-dist`, `pdf-lib`, `jszip`). No custom backend API, user accounts, database, or payment processor exists in this repository.

---

## Executive Summary & Priority Matrix

| Priority | Total Findings | Overall Verdict |
|---|---|---|
| **Critical** | **2** | Deployment config conflict (`wrangler.json` drops trailing slashes while canonicals/sitemap enforce `/`) and live placeholder monetization/broken external links (`https://your-mocktest-site.com`, `#`, `ca-pub-XXXXXXXXXXXXXXXX`). |
| **High** | **5** | Missing security headers/CSP (`_headers`), unenforced 25 MB / PDF page-count upload limits + permissive SVG MIME acceptance, missing unit/integration/reproducible E2E tests, missing Privacy Policy & Terms of Service pages, and missing CI/CD pipeline (`.github/workflows`). |
| **Medium** | **7** | `EmailSignupBar` opaque `no-cors` webhook error blindness + missing anti-spam/rate limits, `scripts/generate-sitemap.js` out-of-sync with trailing-slash sitemap, SPA soft-404 HTTP 200 on invalid URLs, zero error/uptime monitoring, unverified live HTTPS/HSTS config, unverified multi-browser/mobile matrix & print-table semantics on checklist, and missing rollback/DR verification runbook. |
| **Low** | **3** | Unsubscribe gap for email subscribers, dead legacy file `DocumentProportionThumb.jsx`, and stale Lighthouse score verification after theme refactor. |
| **Passed / N/A** | **13+** | 0 `npm audit` vulnerabilities, clean XSS posture, non-persistent local PDF decryption, `ErrorBoundary` + chunk-reload recovery, skip link + keyboard focus, lazy-loaded routes, bundle chunk splitting, and hardened SW cache poisoning protection. |

> **Production Gate Verdict:** **NOT PRODUCTION-READY** until the **Critical** and **High** items below are resolved and tested.

---

## Prioritized Findings (Action Plan Order)

### P0 — Critical Blockers (Fix Immediately Upon Approval)

#### [CRIT-01] Trailing-Slash Conflict Between Cloudflare Config and Canonical/Sitemap URLs
- **Status:** `FAIL`
- **Area:** Caching, Indexing, & SEO
- **Severity:** **Critical**
- **Affected Files & Evidence:**
  - `wrangler.json` lines 4–8 sets `"html_handling": "drop-trailing-slash"`.
  - `public/sitemap.xml` (90 `<loc>` entries), `index.html` line 34 (`https://sarkariformat.com/`), `scripts/prerender-og-html.js` line 44 (`${SITE_URL}/${cleanSlug}/`), and `src/utils/seoHelper.js` lines 169–227 all output trailing-slash URLs (`https://sarkariformat.com/<slug>/`).
- **Plain-English Explanation:** Cloudflare is told to *remove* trailing slashes on requests, while every page's canonical tag and Google sitemap tells search engines the URL *must end* with a slash. That causes redirect loops or causes Google Search Console to treat canonicals and served URLs as mismatched, hurting indexing.
- **Recommended Fix:** Pick one canonical rule everywhere—either change `"html_handling"` in `wrangler.json` to `"force-trailing-slash"` (matching Cloudflare directory `/<slug>/index.html` static assets cleanly) or revert canonicals/sitemap to non-trailing-slash if keeping `"drop-trailing-slash"`.
- **Verification Test:** Deploy to a Cloudflare Workers Assets preview URL (or run `npx wrangler dev`), `curl -I https://<preview>/bpsc-100kb-pdf-compressor` and `curl -I https://<preview>/bpsc-100kb-pdf-compressor/`, and verify HTTP `301`/`308` converges on the exact `<link rel="canonical">` URL with zero redirect loops.

#### [CRIT-02] Live Placeholder Monetization URLs & Empty Ad Containers Enabled in Production Config
- **Status:** `FAIL`
- **Area:** Payment Verification, Monetization Links, & UI Integrity
- **Severity:** **Critical**
- **Affected Files & Evidence:**
  - `src/config/monetization.js` lines 10–18 (`ENABLE_ADSENSE: true`, `ADSENSE_CLIENT_ID: "ca-pub-XXXXXXXXXXXXXXXX"`, `ENABLE_SPONSOR_BANNER: true`, `SPONSOR.url: "#"`) and lines 30–37 (`MOCK_TEST_CONFIG.enabled: true`, `url: "https://your-mocktest-site.com"`).
  - `src/components/AdSlot.jsx` lines 46–51 renders `"AdSense Slot — 728×90 Responsive"` boxes on live routes.
  - `src/components/MockTestPromoSection.jsx` lines 41–64 links buttons to `https://your-mocktest-site.com`.
  - `src/App.jsx` Maker's Note footer claims `"ad-free utility"` while `ENABLE_ADSENSE` is `true` and placeholder ad slots are rendered.
- **Plain-English Explanation:** Real visitors clicking "Attempt Free Mock Test" or "Explore" are sent to a non-existent domain (`your-mocktest-site.com`) or dead `#` anchor, and pages show developer placeholder `"AdSense Slot — 728×90 Responsive"` boxes.
- **Recommended Fix:** Set `ENABLE_ADSENSE: false`, `ENABLE_SPONSOR_BANNER: false`, and `MOCK_TEST_CONFIG.enabled: false` until real publisher IDs and verified destination URLs are ready (or align footer copy if ads are enabled).
- **Verification Test:** Build and inspect rendered routes (`/`, `/bpsc/`, `/checklist/`) to confirm zero `your-mocktest-site.com`, `ca-pub-XXXX`, or `href="#"` monetization anchors appear in the DOM.

---

### P1 — High Severity Findings (Fix Before Public Launch)

#### [HIGH-01] Missing HTTP Security Headers & Content Security Policy (CSP)
- **Status:** `FAIL`
- **Area:** API / Client Security, XSS Defense-in-Depth, Clickjacking
- **Severity:** **High**
- **Affected Files & Evidence:**
  - `public/` has no `_headers` file for Cloudflare Workers Assets/Pages.
  - `vercel.json` lines 1–8 contains only `rewrites`, with no `headers` security rules.
  - `index.html` line 18 uses inline event handler `onload="this.onload=null;this.rel='stylesheet'"`, which is incompatible with a strict `script-src` CSP without hashes or refactor.
- **Plain-English Explanation:** Without HTTP response headers like `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`, browsers have no server-instructed protection against framing/clickjacking or injected third-party scripts (especially important once AdSense scripts load).
- **Recommended Fix:** Replace the inline `onload` handler on the Google Fonts link in `index.html` (or compute an exact CSP hash), add `public/_headers` (and matching `headers` in `vercel.json`) with `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`, and a tight CSP (`default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data:; connect-src 'self' https://script.google.com https://script.googleusercontent.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self';`).
- **Verification Test:** Check response headers on staging with `curl -I <url>` and verify all pages load cleanly in headless Edge with zero CSP violations in DevTools console (including PDF.js web worker and camera modal).

#### [HIGH-02] Unenforced File Upload Size Limits, PDF Page Caps, and SVG MIME Acceptance
- **Status:** `FAIL`
- **Area:** Input Validation & Client-Side DoS Resilience
- **Severity:** **High**
- **Affected Files & Evidence:**
  - `src/components/SmallpdfDropzone.jsx` line 28 claims `"Supports JPG, PNG, PDF up to 25 MB"`.
  - `src/components/PhotoSignatureResizer.jsx` lines 335–341 checks only `!file.type.startsWith("image/")`—no `file.size` check, and accepts `image/svg+xml` (active XML/SVG content).
  - `src/components/BpscKitTab.jsx` lines 191–195 (`handleFile` checks `startsWith("image/")`) and lines 570–578 (`handleFile` checks `.pdf` / `application/pdf` with no size cap).
  - `src/components/pdf/CompressPdfTool.jsx` lines 184–192 and `src/utils/pdfTools.js` lines 52–90 process arbitrary page counts and file sizes in browser memory without checking max bytes or page limits.
- **Plain-English Explanation:** The UI promises a 25 MB limit, but code never enforces it. Dropping a 200 MB file, a 300-page PDF, or an SVG image can freeze or crash the candidate's browser tab, and allowing SVG bypasses raster-only expectations.
- **Recommended Fix:** Add a shared file validator (`MAX_FILE_BYTES = 25 * 1024 * 1024`, allowlist `["image/jpeg", "image/png", "image/webp"]` for photos/signatures and `application/pdf` / `.pdf` magic-byte `%PDF-` check + page cap warning/limit in `pdfTools.js`).
- **Verification Test:** Unit test validator with 0-byte, >25 MB synthetic `File`, `.svg` image, and non-PDF `.exe` renamed to `.pdf`; confirm clear error alert and early return before decoding.

#### [HIGH-03] Zero Automated Unit, Integration, or Reproducible End-to-End Tests
- **Status:** `FAIL`
- **Area:** Unit, Integration, End-to-End, Load, & Security Testing
- **Severity:** **High**
- **Affected Files & Evidence:**
  - `package.json` lines 6–12 contain only `dev`, `build`, `postbuild`, `generate:og`, and `preview`; no `test`, `lint`, or `typecheck` scripts exist.
  - Repository contains zero `*.test.*` / `*.spec.*` files. Core algorithms (`src/utils/imageProcessor.js`, `src/utils/signatureCleaner.js`, `src/utils/pdfTools.js`, `src/utils/filenameHelper.js`, `src/data/examPresets.js`) have no automated regression coverage.
- **Plain-English Explanation:** Every change to image compression, min-KB metadata padding, signature whitening, or preset specs relies solely on manual visual checks. A single regression could silently reject thousands of applicants' files without being caught before deployment.
- **Recommended Fix:** Add Vitest + `@testing-library/react` (plus Playwright for E2E): unit-test `examPresets.js` uniqueness/slug integrity, `filenameHelper.js` character limits (MPSC ≤10 chars), `imageProcessor.js` JPEG min/max KB bounds and JFIF DPI bytes, `signatureCleaner.js` pixel whitening, and Playwright smoke tests uploading a sample image/PDF through `/`, `/bpsc/`, `/dsssb/`, `/pdf/`, and `/checklist/`.
- **Verification Test:** Run `npm test` and `npm run test:e2e` and verify 100% pass rate in headless CI.

#### [HIGH-04] Missing Privacy Policy & Terms of Service Pages
- **Status:** `FAIL`
- **Area:** Privacy Policy, Terms of Service, & Compliance
- **Severity:** **High**
- **Affected Files & Evidence:**
  - `src/App.jsx` lines 578–670 defines no `/privacy/` or `/terms/` routes.
  - `src/App.jsx` lines 696–740 footer has links only for `All Exams`, `BPSC Tools`, `PDF Problem Solver`, `Exam Checklist`, plus static text `Files never leave your browser`.
  - Meanwhile `src/components/EmailSignupBar.jsx` collects email addresses + selected exam and submits them to Google Apps Script, and `src/config/monetization.js` enables `ENABLE_ADSENSE: true` (AdSense policies and India DPDP Act 2023 require explicit privacy/cookie and data-handling notices).
- **Plain-English Explanation:** Even though photos/PDFs stay in the browser, the site collects emails via a newsletter form and plans Google AdSense ads without any Privacy Policy or Terms of Service explaining data collection, cookies, third-party scripts, or disclaimer of exam authority affiliation.
- **Recommended Fix:** Add `/privacy/` and `/terms/` static routes (`PrivacyPolicyPage.jsx` / `TermsPage.jsx`) linked in the footer, clearly disclosing local-only document processing, Google Apps Script email storage & deletion requests, Google AdSense cookies (if enabled), and non-affiliation disclaimer with UPSC/BPSC/SSC portals.
- **Verification Test:** Navigate to `/privacy/` and `/terms/` directly and from the footer; verify HTTP 200 prerendered routes, visible content, and passing accessibility contrast.

#### [HIGH-05] Missing Automated CI/CD Workflow (`.github/workflows`)
- **Status:** `FAIL`
- **Area:** CI/CD, Staging, Rollback, & Disaster Recovery
- **Severity:** **High**
- **Affected Files & Evidence:**
  - `Test-Path .github` returned `False`. No GitHub Actions workflow validates builds, tests, sitemap/prerender consistency, or asset integrity on PRs before pushing to `main`.
- **Plain-English Explanation:** Broken code can be pushed straight to `main` and trigger live production deployment without automated build, test, or lint gates.
- **Recommended Fix:** Add `.github/workflows/ci.yml` running `npm ci`, ESLint, `npm test`, `npm run build`, verifying `dist/sitemap.xml` and `dist/<slug>/index.html` canonical consistency, and smoke-testing `vite preview` before merging PRs.
- **Verification Test:** Open a test PR on GitHub and confirm the workflow runs and blocks merge on a failing check.

---

### P2 — Medium Severity Findings

#### [MED-01] Email Subscription Form Swallows Server Errors (`mode: "no-cors"`) and Lacks Anti-Spam Guard
- **Status:** `PARTIAL`
- **Area:** API Security, CSRF/CORS, Input Validation, Rate Limiting
- **Severity:** **Medium**
- **Affected Files & Evidence:**
  - `src/components/EmailSignupBar.jsx` lines 44–68 calls `fetch(MONETIZATION_CONFIG.EMAIL_WEBHOOK_URL, { method: "POST", mode: "no-cors", ... })` and unconditionally sets `localStorage.setItem("sarkariformat_subscribed", "true")` and displays `"Subscribed! You're on the list."` whenever `fetch` does not throw a network error.
  - Because `mode: "no-cors"` returns an opaque response (`status: 0`), HTTP `4xx`/`5xx` responses or rate-limit rejections from Apps Script are indistinguishable from success. There is also no honeypot field or client-side throttle.
- **Plain-English Explanation:** If the Google Apps Script quota is exceeded or returns an error, users are still told they subscribed and the form permanently hides itself. Bots can also POST repeatedly to the public Apps Script URL.
- **Recommended Fix:** Proxy submissions through a small Cloudflare Worker (`/api/subscribe`) with proper CORS, Turnstile/honeypot check, per-IP rate limiting, and explicit JSON `200`/`4xx` response handling (or configure Apps Script CORS JSON response if supported, removing `no-cors`). Also add an inline client throttle/honeypot field.
- **Verification Test:** Mock a HTTP `500` or `429` response in test and verify the UI surfaces `"Could not submit right now"` without setting `sarkariformat_subscribed`.

#### [MED-02] `scripts/generate-sitemap.js` Out of Sync With Trailing-Slash `sitemap.xml` & `package.json`
- **Status:** `FAIL`
- **Area:** Indexing, Build Automation & SEO
- **Severity:** **Medium**
- **Affected Files & Evidence:**
  - `scripts/generate-sitemap.js` lines 27–30 strip trailing slashes (`locPath.replace(/\/+$/, "")`), contradicting `public/sitemap.xml` (which now uses trailing slashes `/`).
  - `scripts/generate-sitemap.js` does not filter alias slug `neet-postcard-photo-resizer` if run as-is, and is not invoked in `package.json` `build` / `prebuild`.
- **Plain-English Explanation:** Running `node scripts/generate-sitemap.js` after updating `examPresets.js` would silently strip all trailing slashes from `public/sitemap.xml` and reintroduce the duplicate NEET slug.
- **Recommended Fix:** Update `buildUrlEntry` in `scripts/generate-sitemap.js` to match the chosen canonical convention (trailing slash) and ignore non-canonical redirect aliases (`PRESET_SLUG_ALIASES`), then add `"prebuild": "node scripts/generate-sitemap.js"` (or a verification check) in `package.json`.
- **Verification Test:** Run `node scripts/generate-sitemap.js` and verify `git diff public/sitemap.xml` produces zero trailing-slash regressions or duplicate NEET slugs.

#### [MED-03] Unknown URLs Serve HTTP 200 Soft-404 Under Cloudflare SPA Fallback
- **Status:** `PARTIAL`
- **Area:** SEO & Indexing
- **Severity:** **Medium**
- **Affected Files & Evidence:**
  - `wrangler.json` line 7 sets `"not_found_handling": "single-page-application"`.
  - `src/App.jsx` lines 656–662 route `path="*"` to `<ExamLandingPage>`, which renders `"Exam Tool Page Not Found"` (`ExamLandingPage.jsx` lines 80–82) with HTTP `200` on Cloudflare Workers Assets.
- **Plain-English Explanation:** Mistyped URLs (like `/nonexistent-tool/`) look like missing pages visually, but tell Google's crawler `200 OK`, risking soft-404 warnings in Search Console (and missing `<meta name="robots" content="noindex" />` on the fallback state).
- **Recommended Fix:** In `ExamLandingPage.jsx` when `!pageContent` (and `ResizerRouteView` when `isInvalidCategory`), dynamically inject `<meta name="robots" content="noindex, follow" />` via `seoHelper.js`, or serve a real HTTP `404.html` on Cloudflare for non-route assets while routing valid SPA paths explicitly via `_routes` / Worker handler.
- **Verification Test:** Load `/definitely-invalid-route-xyz/` and verify `<meta name="robots" content="noindex, follow" />` is present (and removed upon navigating back to `/`).

#### [MED-04] Zero Production Error Tracking, Uptime Checks, or Performance Telemetry (RUM)
- **Status:** `FAIL`
- **Area:** Backups, Logging, Uptime, & Performance Monitoring
- **Severity:** **Medium**
- **Affected Files & Evidence:**
  - `src/ErrorBoundary.jsx` catches fatal React render crashes locally in UI only (`componentDidCatch` does not report anywhere).
  - No privacy-preserving RUM / Web Vitals script (e.g., Cloudflare Web Analytics beacon) or external uptime monitor config exists in the repository.
- **Plain-English Explanation:** If a browser update or PDF edge case starts crashing users' screens in production (like the `autoPasteIfEmpty` crash discovered earlier), the team has zero alerts or telemetry unless a user reports it manually.
- **Recommended Fix:** Enable privacy-friendly Cloudflare Web Analytics (cookie-free) + external uptime ping (Cloudflare Healthchecks / UptimeRobot on `/`, `/bpsc/`, `/sitemap.xml`) and optional anonymized error-beacon on `ErrorBoundary` (sending only route path + error message, never user file names or contents).
- **Verification Test:** Trigger a synthetic error in staging and confirm the error beacon logs route + message without any PII or document data.

#### [MED-05] Checklist Print Layout Uses Flex Lists While Print CSS Only Tables `<table>` Styling
- **Status:** `PARTIAL`
- **Area:** Mobile Responsiveness, Print UI, & Compatibility
- **Severity:** **Medium**
- **Affected Files & Evidence:**
  - `src/index.css` lines 34–60 defines `@media print` styling for `table`, `th`, `td`, `tr`.
  - `src/components/AllExamsChecklistTab.jsx` lines 405–527 renders checklist items as `<article>` + `<ul>`/`<li>` flex rows rather than a `<table>`, meaning printed checklists do not benefit from the `border`/`break-inside: avoid` rules defined for `tr`/`td`.
  - Also `h1`/`button` interactive elements in `AllExamsChecklistTab.jsx` (`button` hidden globally in `@media print`) look clean, though `li` lacks `break-inside: avoid`.
- **Plain-English Explanation:** Printing the Exam Checklist can split an individual exam requirement item awkwardly across two paper pages because `break-inside: avoid` is applied only to `tr` and not `li`.
- **Recommended Fix:** Add `li, article { break-inside: avoid; }` and clean subtle `1px` borders for `#main-content ul li` inside `@media print` in `src/index.css`.
- **Verification Test:** Open `/checklist/` in headless Edge/Chrome, export `Page.printToPDF`, and inspect page breaks and borders.

#### [MED-06] Multi-Browser, Mobile Device, Load, and Live Security Header Checks Not Verified
- **Status:** `NOT VERIFIED`
- **Area:** Browser Compatibility, Mobile Responsiveness, Load & Security Testing
- **Severity:** **Medium**
- **Affected Files & Evidence:**
  - Earlier verification checked desktop headless Edge (`127.0.0.1` via `vite preview`) only for DOM render & console errors on `/`, `/bpsc`, `/dsssb`, `/pdf`, `/checklist`.
  - Mobile iOS Safari (especially `getUserMedia` webcam permissions, `OffscreenCanvas`/`HTMLCanvasElement` limits on 12 MP iPhone photos, and PDF.js worker memory under iOS Safari RAM limits), Firefox, and Android Chrome file-upload -> compress -> download workflows have **not** been tested.
  - `vercel.json` SPA rewrites vs `wrangler.json` live Cloudflare Workers response headers (HTTPS, HSTS, SSL/TLS mode) have **not** been tested against live/staging endpoints from this environment.
- **Plain-English Explanation:** Desktop rendering passed, but real mobile uploads (especially large iPhone HEIC/12 MP JPGs or multi-page PDFs) and live CDN TLS/HSTS headers have not yet been verified end-to-end.
- **Recommended Fix:** Run Playwright mobile viewport (`375×812`) E2E uploads (JPG + PDF), test Safari/iOS Safari manually (BrowserStack or physical device), and run `curl -I` / Mozilla Observatory / SSL Labs against live Cloudflare domain.
- **Verification Test:** Execute E2E Playwright upload test across Chromium & WebKit mobile profiles with 10 MB JPG and 10-page PDF inputs.

#### [MED-07] Missing Staging / Rollback / Disaster Recovery Verification Runbook
- **Status:** `PARTIAL`
- **Area:** CI/CD, Staging, Rollback, & Disaster Recovery
- **Severity:** **Medium**
- **Affected Files & Evidence:**
  - `DEPLOY.md` documents initial GitHub -> Cloudflare Pages / Vercel setup, but lacks staging preview verification steps, DNS/CDN rollback instructions, and `ErrorBoundary`/Service Worker emergency cache-purge instructions (note: `DEPLOY.md` line 11 also points to `file:///src/config/monetization.js`, a broken local link outside workspace root when viewed on GitHub).
- **Plain-English Explanation:** If a bad build ships (especially with an aggressive Service Worker), there is no documented fast rollback or SW kill-switch procedure.
- **Recommended Fix:** Document Cloudflare Pages/Workers instant deployment rollback steps, add a Service Worker emergency unregister/bump note in `DEPLOY.md`, and fix `file:///...` links in `DEPLOY.md` to relative repo paths (`src/config/monetization.js`).
- **Verification Test:** Review `DEPLOY.md` links on GitHub and test rolling back a preview deployment in Cloudflare dashboard.

---

### P3 — Low Severity & Technical Debt Findings

#### [LOW-01] No Email Unsubscribe Mechanism or Confirmation Notice
- **Status:** `PARTIAL`
- **Area:** Privacy & User Data Control
- **Severity:** **Low**
- **Affected Files & Evidence:** `src/components/EmailSignupBar.jsx` lines 10–167 stores subscriber status locally and sends email to `EMAIL_WEBHOOK_URL`, with no inline privacy notice or unsubscribe link/instructions.
- **Recommended Fix:** Add a one-line privacy disclosure below the signup input and an unsubscribe link/email address inside the outbound Apps Script confirmation emails.
- **Verification Test:** Visual inspection of `EmailSignupBar` and test signup email footer.

#### [LOW-02] Unused Legacy Component `DocumentProportionThumb.jsx` Left in Repository
- **Status:** `PARTIAL`
- **Area:** Code Hygiene & Maintainability
- **Severity:** **Low**
- **Affected Files & Evidence:** `src/components/DocumentProportionThumb.jsx` (`4,047` bytes) is no longer imported anywhere after replacing card sketches with `ExamMonogramBadge.jsx` (confirmed via `Select-String`).
- **Recommended Fix:** Delete `src/components/DocumentProportionThumb.jsx` (or move to archive if needed) to keep `src/` clean.
- **Verification Test:** Search `src/` for references, delete file, and run `npm run build`.

#### [LOW-03] Lighthouse Score After Warm Paper Theme & Accessibility Updates Not Re-Verified
- **Status:** `NOT VERIFIED`
- **Area:** Accessibility & Core Web Vitals Performance
- **Severity:** **Low**
- **Affected Files & Evidence:** `src/index.css`, `src/App.jsx`, `src/components/*` recently changed palette (`stone-500` `"Verified for 2026–27 Guidelines • Updated Dec 2026"` on `#FAF8F5`—contrast ratio of `#78716C` on `#FAF8F5` is ~4.6:1, borderline for `12px` AA 4.5:1 if rendered over white/tinted borders!).
- **Recommended Fix:** Upgrade `text-stone-500` credibility dates/labels to `text-stone-600` (`#57534E`, >7:1 contrast on `#FAF8F5` and `#FFFFFF`) and run Lighthouse CI on `/`, `/bpsc/`, `/dsssb/`, `/checklist/`.
- **Verification Test:** Run `npx lighthouse http://127.0.0.1:4173/ --only-categories=accessibility,performance,seo,best-practices` and confirm ≥ 95–100 across categories.

---

## Complete Audit Checklist Across All 10 Domains

| # | Audit Category / Check | Status | Severity | Evidence / Affected Files |
|---|---|---|---|---|
| 1a | User Authentication & Sessions | `NOT APPLICABLE` | Info | 100% stateless client-side SPA; no login, JWT, or session cookies (`src/App.jsx`). |
| 1b | Authorization & RBAC Permissions | `NOT APPLICABLE` | Info | No multi-user roles or protected backend endpoints. |
| 1c | Browser Camera Permission Handling | `PASS` | Info | `src/components/CameraCaptureModal.jsx` handles `NotAllowedError` / `NotFoundError` cleanly and stops all `MediaStreamTrack`s on capture/close/unmount. |
| 2a | SQL Injection | `NOT APPLICABLE` | Info | No SQL database or server query layer exists. |
| 2b | XSS / Dangerous DOM Sinks | `PASS` | Info | Zero `dangerouslySetInnerHTML`, `eval`, `new Function`, or `document.write`; `scripts/prerender-og-html.js` escapes HTML (`escapeAttr`, `escapeHtmlText`, `\u003c`). |
| 2c | CSRF & External API Webhook Handling | `PARTIAL` | Medium | `src/components/EmailSignupBar.jsx` uses `fetch(..., { mode: "no-cors" })` to Google Apps Script; opaque response hides errors (see `[MED-01]`). |
| 2d | CORS Configuration | `NOT APPLICABLE` / `NOT VERIFIED` | Info | No custom backend API; external Apps Script CORS headers live outside repo. |
| 2e | Rate Limiting & Bot Protection | `FAIL` | Medium | `EmailSignupBar.jsx` posts directly to public Apps Script URL with no honeypot/Turnstile/throttle (`[MED-01]`). |
| 2f | File Upload Input Validation & DoS Caps | `FAIL` | High | Dropzone claims 25 MB limit (`SmallpdfDropzone.jsx`), but `PhotoSignatureResizer.jsx`, `BpscKitTab.jsx`, `CompressPdfTool.jsx`, and `pdfTools.js` lack size/page-count enforcement and allow `image/svg+xml` (`[HIGH-02]`). |
| 2g | HTTP Security Headers & CSP | `FAIL` | High | Missing `public/_headers`, missing `headers` in `vercel.json`, and inline `onload` in `index.html` (`[HIGH-01]`). |
| 3a | Hardcoded Secrets / Credentials Scan | `PASS` | Info | Zero API keys/PATs/private keys in workspace (`Select-String` scan); `.gitignore` ignores `.env*` & `*.local`. |
| 3b | Environment Variables (`SITE_URL`) | `PASS` | Info | `scripts/prerender-og-html.js` and `scripts/generate-sitemap.js` support `process.env.SITE_URL`; client bundle exposes only public `MONETIZATION_CONFIG`. |
| 3c | Database Permissions & Password Hashing | `NOT APPLICABLE` | Info | No DB or stored user passwords; PDF unlock passwords stay ephemeral in memory (`src/utils/pdfTools.js`, `src/components/pdf/UnlockPdfTool.jsx`). |
| 3d | Encryption in Transit / At Rest | `PASS` / `NOT VERIFIED` | Medium | No sensitive PII persisted at rest in `localStorage`; live TLS enforcement cannot be verified offline (`[MED-06]`). |
| 3e | Dependency Vulnerabilities (`npm audit`) | `PASS` | Info | `npm audit` executed `2026-12-16` returned `found 0 vulnerabilities` across all `package-lock.json` dependencies. |
| 4a | Payment Verification & Webhooks | `NOT APPLICABLE` | Info | Free tool with zero checkout/Stripe/Razorpay flows. |
| 4b | Monetization Placeholders Live | `FAIL` | Critical | `src/config/monetization.js` ships active placeholders `ca-pub-XXXXXXXXXXXXXXXX`, `https://your-mocktest-site.com`, and `url: "#"` (`[CRIT-02]`). |
| 4c | Client Error Handling & Recovery | `PASS` | Info | `src/ErrorBoundary.jsx` + `src/main.jsx` `vite:preloadError` guard + `PasswordException` UI mapping in `pdfTools.js` verified. |
| 5a | Mobile Responsiveness & Browser Matrix | `NOT VERIFIED` | Medium | Desktop Edge CDP passed; mobile iOS Safari, Firefox, and touch crop/upload flows unverified (`[MED-06]`). |
| 5b | Print Stylesheet vs Checklist Markup | `PARTIAL` | Medium | `index.css` `@media print` sets `break-inside: avoid` on `tr`, missing `AllExamsChecklistTab.jsx` `<ul>/<li>` items (`[MED-05]`). |
| 5c | Accessibility (Skip Link, Contrast, ARIA) | `PARTIAL` | Low | Skip link (`#main-content`), `aria-label`, `role="status"` implemented; `text-stone-500` contrast & post-theme Lighthouse run `[LOW-03]` need verification. |
| 6a | Production Build & Bundle Splitting | `PASS` | Info | `npm run build` passes (`vite.config.js` chunks `vendor-react`, `vendor-pdfjs`, `vendor-pdflib`; lazy routes via `React.lazy`); note large `pdf.worker.min` (`1.27 MB`, loaded lazily). |
| 6b | Caching & Service Worker Safety | `PASS` | Info | `public/sw.js` uses timestamped cache keys (`__BUILD_TIMESTAMP__`), rejects `text/html` fallback poisoning on `.js`/`.css`, and cleans old caches on activate. |
| 6c | Trailing-Slash Config vs Canonical/Sitemap | `FAIL` | Critical | `wrangler.json` `"drop-trailing-slash"` contradicts trailing-slash canonicals & `public/sitemap.xml` (`[CRIT-01]`). |
| 6d | Sitemap Generator Script Sync | `FAIL` | Medium | `scripts/generate-sitemap.js` generates non-trailing-slash URLs and isn't wired into `build` (`[MED-02]`). |
| 6e | Invalid Route Soft-404 Handling | `PARTIAL` | Medium | Unknown slugs return HTTP `200` SPA fallback without `<meta name="robots" content="noindex" />` (`[MED-03]`). |
| 7a | Unit & Integration Tests | `FAIL` | Critical/High | Zero unit/integration tests and no `test` script in `package.json` (`[HIGH-03]`). |
| 7b | End-to-End (E2E) Tests | `PARTIAL` | High | Ad-hoc Edge CDP verified `/`, `/bpsc`, `/dsssb`, `/pdf`, `/checklist` render; no automated E2E file upload/download tests exist in repo (`[HIGH-03]`). |
| 7c | Load & Stress Testing | `NOT VERIFIED` | Medium | No memory/CPU stress tests run on multi-page PDFs or large mobile photos (`[MED-06]`). |
| 7d | Security Testing (DAST / Headers) | `NOT VERIFIED` | Medium | Static pattern scan & `npm audit` passed; no live security header or DAST scan run (`[HIGH-01]`, `[MED-06]`). |
| 8a | Backups | `NOT APPLICABLE` | Info | Stateless repository; no persistent database to back up. |
| 8b | Error Logging, Uptime & RUM Monitoring | `FAIL` | Medium | Zero error telemetry, RUM metrics, or uptime alerts configured (`[MED-04]`). |
| 9a | Privacy Policy & Terms of Service | `FAIL` | High | No `/privacy/` or `/terms/` routes despite email capture & planned AdSense (`[HIGH-04]`). |
| 9b | Account Deletion | `NOT APPLICABLE` | Info | No accounts exist (email unsubscribe noted in `[LOW-01]`). |
| 9c | HTTPS & HSTS Enforcement | `NOT VERIFIED` | Medium | Canonical tags use `https://`, but live Cloudflare SSL mode (`Full (Strict)`) and HSTS headers unverified (`[MED-06]`). |
| 10a | CI/CD Pipeline | `FAIL` | High | No `.github/workflows` automated checks on PR/push (`[HIGH-05]`). |
| 10b | Staging, Rollback & Disaster Recovery | `PARTIAL` | Medium | `DEPLOY.md` covers Cloudflare/Vercel setup, but omits rollback steps, SW cache recovery, and has broken `file:///` links (`[MED-07]`). |

---

## Verification Commands Already Executed During This Audit
1. **Static File & Secret Scan:** Scanned all `src/**/*.js`, `src/**/*.jsx`, `index.html` for `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function`, `document.write`, `fetch(`, `XMLHttpRequest`, `localStorage`, `sessionStorage`, `ghp_`, `sk_live`, `AIza`, and upload guards.
2. **Dependency Vulnerability Audit:** `npm audit` -> `found 0 vulnerabilities`.
3. **Production Build (`npm run build` at commit `5c949d9`):** Exited `0`, `2448` modules transformed, `89` prerendered landing pages verified.

---

## Next Steps (Awaiting Approval Before Editing Production Code)
No application source files were altered during this audit. Upon your approval, recommended fix order is:
1. **Resolve `[CRIT-01]` & `[MED-02]`:** Align `wrangler.json` `"html_handling"` (`"force-trailing-slash"` or `"drop-trailing-slash"`) with `public/sitemap.xml`, `scripts/generate-sitemap.js`, `scripts/prerender-og-html.js`, and `src/utils/seoHelper.js`.
2. **Resolve `[CRIT-02]`:** Disable unconfigured monetization placeholders (`ENABLE_ADSENSE`, `ENABLE_SPONSOR_BANNER`, `MOCK_TEST_CONFIG.enabled`) in `src/config/monetization.js` until live IDs/domains exist.
3. **Resolve `[HIGH-01]` & `[HIGH-02]`:** Add `public/_headers` + `vercel.json` CSP/security headers (refactor inline `onload` in `index.html`) and enforce 25 MB / raster MIME / PDF validation guards across upload handlers.
4. **Resolve `[HIGH-03]`, `[HIGH-04]`, `[HIGH-05]`:** Add `/privacy/` and `/terms/` routes, Vitest unit tests + Playwright E2E smoke tests, and `.github/workflows/ci.yml`.
