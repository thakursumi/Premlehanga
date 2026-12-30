# 19 — Go-Live Acceptance Checklist — Prem Lehanga Studio (Phase 20)

Every `[x]` item below is backed by direct Phase 19–20 verification evidence. Every `[ ]` item remains genuinely pending external setup, owner approval, or live staging QA.

## A. Application Codebase & Security (Verified Locally)

- [x] `npm run build` succeeds cleanly (`vite@6.4.6`, `2.58s`, `dist/` clean).
- [x] `npm audit` reports **`0 vulnerabilities`** (`129` packages audited).
- [x] `npm run test:unit` passes **`40/40`** tests across 8 test suites (including `phase19Contracts.test.mjs`).
- [x] `npm run test:e2e` passes **`26/26`** Playwright Chromium tests (`1.2m` in final Phase 20 run).
- [x] Live smoke probes verified (`HEALTH: 200`, `CATALOG: 200`, `ADMIN_UNAUTH: 503`, `CRON_UNAUTH: 503`, `WA_WH_UNCONF: 503`, `PREVIEW_HOME/FAQ/ADMIN: 200`).
- [x] `444/444` responsive checks across `36` routes (`320px–3440px`) in Chromium: `0` overflows, `0` broken images, `0` iOS auto-zoom inputs.
- [x] Security hardening verified: `vercel.json` + API headers, `safeDecode` (`400`), `isSafeMediaUrl` (`400`), `readRawBody` (`413`), `followUpDate` ISO check (`400`), `verifiedEmail` check, `scrypt` passwords, hashed `HttpOnly` sessions, CSRF header, 4-role RBAC, last-owner guard, magic-byte uploads, formula-safe CSV exports.
- [x] Zero leaked secrets across `src/`, `server/`, `api/`, `dist/`, `.env.example`, `vercel.json`, and `audit/`.
- [x] SQLite database clean & verified: `integrity_check = ok`, `0` FK errors, migrations `[1, 2, 3, 4]`, `admins: 0`, `collections: 4`, `products: 5`, `appointments: 0`, `outbox: 0`; online `backup()` + restore rehearsed.
- [x] No fabricated reviews, prices, addresses, phone numbers, WhatsApp buttons (`0` on `/contact`), or fake delivery states anywhere in UI.

## B. External Infrastructure, Accounts & Approvals (Pending — Blocking Launch)

- [ ] Private Git repository initialized with `.gitignore` & protected `main` branch (`DEBT-01`).
- [ ] Serverless database migrated to managed **Postgres / Turso** + **S3 / R2 / Supabase Storage** (`EXT-01`).
- [ ] Distributed rate limiting configured via Redis / Upstash / Vercel WAF (`EXT-02`).
- [ ] `ALLOWED_ORIGIN`, `CRON_SECRET`, and external 5-min cron scheduler configured in Vercel (`EXT-05`).
- [ ] **Resend** domain DNS (`SPF`/`DKIM`/`DMARC`), API key, webhook secret, and live delivery verified (`EXT-03`).
- [ ] **Meta WhatsApp Business Cloud API**, System User token, App Secret, verify token, approved templates, and live delivery verified (`EXT-04`).
- [ ] Production Owner account provisioned securely via `npm run admin:create` (`EXT-06`).
- [ ] Verified phone, email, address, hours, Google Maps URL populated in `/admin/settings` (`EXT-07`).
- [ ] Legal counsel approval obtained & 3 policy pages toggled `Draft → Published` (`EXT-08`).
- [ ] Studio-verified photography approved, `.mp4` reels compressed with `ffmpeg`, `noindex, nofollow` lifted, `sitemap.xml`/`robots.txt`/JSON-LD & production CSP finalized (`EXT-09`, `EXT-10`).
- [ ] Cross-browser Playwright Firefox/WebKit revision sync, physical iOS/Android/Safari/Firefox device QA, and Lighthouse audit completed (`DEBT-06`).
- [ ] Staging Preview deployment passed all smoke tests and written **Owner Go-Live Authorization** received before `vercel --prod`.
