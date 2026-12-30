# 13 — Production Deployment Guide — Prem Lehanga Studio (Phase 20)

> **Authorization Notice:** No public deployment (`vercel --prod`) was executed during Phase 20. Follow this runbook only after closing the mandatory blockers in [11_FINAL_ISSUE_REGISTER.md](./11_FINAL_ISSUE_REGISTER.md) and receiving explicit studio owner authorization.

## Prerequisites Before Deploying

1. **Initialize Version Control:** Create a private Git repository (`git init`), add a `.gitignore` excluding `.env`, `node_modules/`, `dist/`, `data/*.sqlite*`, `data/uploads/`, and Playwright artifacts. Push to a protected `main` branch.
2. **Replace Serverless-Ephemeral Persistence (`EXT-01`):**
   - Port `server/db.js` to managed **Postgres** or **Turso (libSQL)** with durable schema migrations `[1..4]`.
   - Move `data/uploads/` handling in `server/adminService.js` to object storage (**Cloudflare R2**, **S3**, or **Supabase Storage**).
   - Add distributed rate limiting (**Upstash Redis** / Vercel WAF) replacing in-memory IP buckets (`EXT-02`).
3. **Verify Production Media & Brand Assets:** Replace concept photography with studio-approved images, optionally replace `prem-logo.svg` background, and compress `.mp4` lookbook reels with `ffmpeg`.
4. **Update SEO Directives for Launch:** Remove `noindex, nofollow` from `index.html`, generate `sitemap.xml` + `robots.txt` for `https://premlehanga.vercel.app/`, and finalize `Content-Security-Policy` inside `vercel.json`.

## Step-by-Step Deployment Procedure (Vercel)

1. **Link Project (Staging First):** Connect the private Git repo to Vercel. Framework preset: **Vite** (`Build Command: npm run build`, `Output Directory: dist`). Confirm `vercel.json` rewrites (`/api/(.*)` → `/api/$1`, SPA fallback → `/index.html`) and security headers remain intact.
2. **Configure Production Environment Variables:** Add every required variable from [12_PRODUCTION_ENVIRONMENT_CHECKLIST.md](./12_PRODUCTION_ENVIRONMENT_CHECKLIST.md) inside Vercel Project Settings → Environment Variables (set strictly for **Production** and distinct credentials for **Preview**). Never store real secrets in client `VITE_*` variables.
3. **Run Database Migrations & Seed Check:** Apply migrations `[1..4]` on the managed production database and verify `collections` (`4`) and `products` (`5`) exist without test rows (`appointments = 0`, `outbox = 0`).
4. **Provision the Owner Account:** Run `npm run admin:create -- --email <owner@studio-domain> --name "<Owner Name>" --role owner` securely in an environment connected to the production DB (interactive password prompt or secret manager — never shell history).
5. **Deploy to Staging / Preview URL First:** Trigger a Preview deployment, then run smoke checks against the Preview URL:
   - `GET /api/health` → `200` (`ok: true`)
   - `GET /api/public/catalog` → `200`
   - `GET /api/admin/dashboard` (unauthenticated) → `401`
   - `POST /api/jobs/notifications/process` (no bearer token) → `401`
   - `GET /api/webhooks/whatsapp` (wrong token) → `403`
   - Public routes `/`, `/collections`, `/faq`, `/contact`, `/admin/login` → `200`
6. **Configure External Webhooks & Cron Scheduler:**
   - **Resend Webhook:** Point to `https://<domain>/api/webhooks/resend` with `RESEND_WEBHOOK_SECRET`; verify DNS `SPF`/`DKIM`/`DMARC`.
   - **Meta WhatsApp Webhook:** Point to `https://<domain>/api/webhooks/whatsapp` using `WHATSAPP_WEBHOOK_VERIFY_TOKEN` and `WHATSAPP_APP_SECRET`.
   - **External Scheduler (Vercel Cron / GitHub Actions / Cron-Job):** Configure a POST every 5 minutes to `https://<domain>/api/jobs/notifications/process` with `Authorization: Bearer <CRON_SECRET>`.
7. **Live Provider Verification:** Inside `/admin/notifications`, run the built-in Resend `GET /domains` and Meta `/{phoneId}` connectivity probes, then send a single authorized test booking to the studio owner's own address/number.
8. **Content & Legal Sign-Off:** Populate verified phone, email, address, hours, and Maps URL in `/admin/settings`; publish the 3 legally approved policies in `/admin/content`; enable live slots in `/admin/availability` once confirmed.
9. **Promote to Production:** Only after Steps 1–8 pass and [19_GO_LIVE_ACCEPTANCE_CHECKLIST.md](./19_GO_LIVE_ACCEPTANCE_CHECKLIST.md) is signed off, promote the verified build to Production (`https://premlehanga.vercel.app/`).
