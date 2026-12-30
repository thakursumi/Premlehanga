# 11 — Final Issue Register — Prem Lehanga Studio (Phase 20)

Consolidated register of all verified Phase 19 fixes and remaining open/external items as of Phase 20 certification.

## A. Verified Fixed Issues (Closed in Codebase)

| ID | Severity | Component / File | Resolution & Regression Evidence | Status |
| --- | :---: | --- | --- | :---: |
| `P19-01` | **P0/P1** (CVE) | `package.json` / `package-lock.json` | Safe `npm audit fix` (no `--force`) resolved 4 advisories (`vite@6.4.6`, `react-router*`, `semver`) → **`0 vulnerabilities`**. | **Closed** |
| `P19-02` | **P2** | `server/apiHandler.js` | Added `X-Frame-Options: DENY` & `Referrer-Policy: strict-origin-when-cross-origin`; `safeDecode()` returns HTTP `400` on malformed `%` encoding. | **Closed** |
| `P19-03` | **P1** | `server/adminService.js` | Added `isSafeMediaUrl()` rejecting `javascript:`, `data:text/html`, and protocol-relative `//` URLs (`400`). | **Closed** |
| `P19-04` | **P2** | `vercel.json` | Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `HSTS` (closes `PLS-010`). | **Closed** |
| `P19-05` | **P2** | `package.json`, `server/adminService.js` | Bound `dev`/`preview` to `127.0.0.1`; validated `verifiedEmail` via `EMAIL_RE` in `updateSettings`. | **Closed** |
| `P19-06` | **P1** | `server/apiHandler.js` (`readRawBody`) | Replaced synchronous `req.destroy()` with `tooLarge` drain flag so HTTP `413` JSON flushes cleanly (`phase19Contracts.test.mjs`). | **Closed** |
| `P19-07` | **P2** | `server/adminService.js` (`enquiries`) | Added `isValidIsoDate()` validation for `followUpDate` in `createEnquiry`/`updateEnquiry` (`phase19Contracts.test.mjs`). | **Closed** |
| `P17-01`–`04` | **P2** | `src/styles*.css`, `AdminLoginPage.jsx` | Mobile inputs/selects/textareas bumped to `16px` (`0` iOS auto-zoom risks), mobile labels `>=11px`, `100dvh` + `env(safe-area-inset-*)`. | **Closed** |

## B. Open External Prerequisites & Pre-Launch Blockers

| ID | Severity | Area | Issue / Prerequisite | Launch-Blocking? |
| --- | :---: | --- | --- | :---: |
| `EXT-01` | **P0** | Persistence | Local SQLite (`data/prem-appointments.sqlite`) and disk uploads (`data/uploads/`) are ephemeral on serverless Vercel (`/tmp`); requires managed **Postgres / Turso** + **S3 / R2 / Supabase Storage**. | **Yes** |
| `EXT-02` | **P0** | Rate Limiting | In-memory IP rate-limit buckets reset across serverless cold starts/instances; requires Redis / Upstash / edge WAF. | **Yes** |
| `EXT-03` | **P0** | Email Provider | `RESEND_API_KEY`, verified domain DNS (`SPF`/`DKIM`/`DMARC`), `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET`, and `STUDIO_NOTIFY_EMAIL` unset. | **Yes** |
| `EXT-04` | **P0** | WhatsApp API | Meta Business / WABA, `WHATSAPP_PHONE_NUMBER_ID`, System User token, `WHATSAPP_APP_SECRET`, verify token, and approved `WHATSAPP_TEMPLATE_*` names unset. | **Yes** |
| `EXT-05` | **P0** | Scheduled Jobs | `CRON_SECRET` unset; no external cron trigger calling `POST /api/jobs/notifications/process` configured. | **Yes** |
| `EXT-06` | **P0** | Admin Provision | `admin_users` table intentionally has `0` rows (fail-closed `503`); Owner must run `npm run admin:create` in production. | **Yes** |
| `EXT-07` | **P0** | Business Info | Verified phone, email, physical address, weekly hours, Google Maps URL, and WhatsApp click-to-chat number remain blank. | **Yes** |
| `EXT-08` | **P0** | Legal Policies | Legal counsel approval required before moving `/privacy-policy`, `/terms-and-conditions`, and `/appointment-policy` from `Draft` to `Published`. | **Yes** |
| `EXT-09` | **P1** | SEO / Indexing | `noindex, nofollow` remains intentionally enabled during preview; lift only on official public launch. Add production CSP, `sitemap.xml`, `robots.txt`, and JSON-LD. | **Yes** |
| `EXT-10` | **P1** | Imagery / Media | `7/18` Phase 03 image slots were upstream quota-blocked (`HTTP 429`); concept visuals need studio-verified photography; `38.48 MiB` `.mp4` reels need `ffmpeg` compression. | **Yes** *(for real catalog)* |

## C. Open Non-Blocking Technical Debt & QA Gaps

| ID | Severity | Area | Description | Launch-Blocking? |
| --- | :---: | --- | --- | :---: |
| `DEBT-01` | **P2** | Version Control | No `.git` repository initialized in workspace. | Recommended pre-launch |
| `DEBT-02` | **P2** | Static Analysis | No ESLint / TypeScript check script configured (`PLS-035`). | No |
| `DEBT-03` | **P2** | Brand Mark | `/assets/brand/prem-logo.svg` retains dark `#061629` background (`PLS-033`). | No |
| `DEBT-04` | **P3** | Social Links | Storefront Instagram links point to identical profile URL (`PLS-034`). | No |
| `DEBT-05` | **P2** | Bundle Size | Vite warns on main chunk `index-*.js` (`636.26 kB` raw / `192.55 kB` gzip; `>500 kB` warning). | No |
| `DEBT-06` | **P2** | Browser Matrix | Playwright cache holds `firefox-1572`/`webkit-2388` vs expected `1555`/`2370`; physical iOS/Android/Safari/Firefox QA & Lighthouse not run. | Recommended pre-launch |
| `DEBT-07` | **P2** | Prompt Sequence | Phases 12 (Brand Story) and 18 (Dedicated Perf/SEO/A11y) were skipped in prompt numbering. | No *(audit gap noted)* |
