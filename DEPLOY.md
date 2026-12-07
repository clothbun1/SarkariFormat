# Deploying SarkariFormat (Step-by-Step Beginner Guide)

**SarkariFormat** is a 100% client-side Vite + React application (`dist/` static output). It requires **no backend server, no database, and no paid hosting plan** — making it free to host on **Cloudflare Pages** (recommended for unlimited bandwidth) or **Vercel**.

---

## Before You Start: Custom Domain & Branding Check

1. Make sure you have a free [GitHub account](https://github.com/signup).
2. Optional: If you are using a custom domain other than `sarkariformat.com`, set an environment variable named `SITE_URL` (for example `https://yourdomain.com`) in Cloudflare Pages or Vercel before building so `sitemap.xml`, `robots.txt`, canonical tags, and Open Graph URLs automatically match your domain.
3. Optional: If you want to enable Google AdSense slots or Email Alerts webhook, update [src/config/monetization.js](file:///src/config/monetization.js) and push the commit.

---

## Part 1: Push Your Project to GitHub

1. Create a new **empty** repository on GitHub (e.g. named `sarkariformat`). Do **not** check "Add a README" or ".gitignore" when creating it on GitHub.
2. Open **PowerShell** (or Terminal) inside your project folder:
   ```powershell
   cd C:\Users\Cirti\OneDrive\Desktop\exam-form-tools
   ```
3. Initialize Git, commit your files, and push to GitHub (replace `YOUR_USERNAME` and `sarkariformat` with your actual GitHub repo URL):
   ```powershell
   git init
   git add .
   git commit -m "Initial SarkariFormat production release"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/sarkariformat.git
   git push -u origin main
   ```
   > **Tip:** Verify `.gitignore` excludes `node_modules` and `dist` before committing so your repository stays lightweight and fast to push.

Whenever you update presets or code in the future, push updates with:
```powershell
git add .
git commit -m "Update exam rules"
git push
```
Both Cloudflare Pages and Vercel will automatically rebuild and redeploy your live site within ~60 seconds.

---

## Part 2: Deploy Free on Cloudflare Pages (Recommended)

Cloudflare Pages includes **free global CDN, automatic SSL/HTTPS, unlimited bandwidth**, and automatic GitHub deployments.

1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Authorize GitHub and select your `sarkariformat` repository.
3. Enter these exact **Build Settings**:
   - **Production branch:** `main`
   - **Framework preset:** `Vite` (or `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Expand **Environment variables** (optional):
   - Add `NODE_VERSION` = `22` (or `20`) so Cloudflare uses a modern Node.js runtime.
   - Add `SITE_URL` = `https://sarkariformat.com` (replace with your live domain).
5. Click **Save and Deploy**.
   - During the build, `npm run build` runs [scripts/generate-sitemap.js](file:///scripts/generate-sitemap.js), `vite build`, and [scripts/prerender-og-html.js](file:///scripts/prerender-og-html.js).
   - [wrangler.json](file:///wrangler.json) configures Cloudflare Workers Static Assets with `"not_found_handling": "single-page-application"` so unknown client routes serve `index.html` with HTTP 200 while `dist/<slug>/index.html` serves pre-rendered Open Graph & SEO tags for exam URLs.
6. Once finished, Cloudflare gives you a live `.pages.dev` URL (e.g. `https://sarkariformat.pages.dev`).

---

## Part 3: Alternative Deployment on Vercel

Your repository already includes [vercel.json](file:///vercel.json) with SPA fallback rewrites.

1. Log in to [Vercel](https://vercel.com/) → **Add New…** → **Project**.
2. Import your GitHub `sarkariformat` repository.
3. Confirm the **Build & Output Settings** (auto-detected for Vite):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. (Optional) Under **Environment Variables**, add `SITE_URL` = `https://your-domain.com`.
5. Click **Deploy**.

---

## Part 4: Link Your Custom Domain & Submit Sitemap to Google

### A. Connect Custom Domain (Example: `sarkariformat.com`)

- **On Cloudflare Pages:**
  1. Open your Pages project → **Custom domains** → **Set up a custom domain**.
  2. Type `sarkariformat.com` (and optionally `www.sarkariformat.com`).
  3. If your domain nameservers are on Cloudflare, DNS records (`CNAME`) and free SSL/TLS certificates are configured automatically within a few minutes.
- **On Vercel:**
  1. Open Project **Settings** → **Domains** → Add `sarkariformat.com`.
  2. Point your domain registrar's `A` record (`76.76.21.21`) and `CNAME` (`www` → `cname.vercel-dns.com`) as shown in Vercel's dashboard.

### B. Verify Live SEO & Social Previews

After deployment, check these live URLs in your browser:
- `https://yourdomain.com/sitemap.xml` — should return valid XML listing `/` and all 85+ exam landing pages.
- `https://yourdomain.com/robots.txt` — should allow crawling and point to your `sitemap.xml`.
- `https://yourdomain.com/ssc-signature-resizer` — should load directly without a 404.
- Test WhatsApp / Telegram / LinkedIn / X link previews to verify `1200×630` Open Graph cards appear cleanly.

### C. Submit `sitemap.xml` to Google Search Console

1. Open [Google Search Console](https://search.google.com/search-console) and click **Add property**.
2. Choose **Domain** (`sarkariformat.com`) and verify ownership via the DNS TXT record provided by Google.
3. In the left sidebar, open **Sitemaps**.
4. Under **Add a new sitemap**, enter `sitemap.xml` and click **Submit**.
5. Use **URL Inspection** to test 2–3 high-priority pages (such as `/` and `/ssc-signature-resizer`) and click **Request Indexing** to speed up initial discovery.
