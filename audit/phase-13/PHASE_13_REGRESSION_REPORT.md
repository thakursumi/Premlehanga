# Phase 13 — Regression & Readiness Report

**Final Phase 13 Status:** `PASS WITH DOCUMENTED LIMITATIONS` *(Local end-to-end persistence verified; production cloud DB, live hours, notifications, and admin auth remain prerequisites before public launch)*  
**Local Preview URL:** `http://127.0.0.1:4198/` (API proxy → `http://127.0.0.1:3001`)  
**Next Phase:** Phase 14 (not started — awaiting user authorization)

## 1. Regression Summary
- **CSS token check:** `186` defined tokens, `0` undefined.
- **Unit & API integration tests:** **`24 / 24 passed`** (`1,470.9ms`).
- **Production build (`vite build`):** **Passed** in `10.44s` (`dist/assets/index-B--_hv1L.css 165.70 kB`, `dist/assets/index-CPmN93AL.js 600.13 kB` / `181.19 kB` gzip).
- **Playwright E2E:** `24 / 24` effective passes against live API + SQLite (`21/24` initial + `3/3` after selector/wait updates).
- **12-width responsive sweep (`/contact`):** `0 / 12` overflow (`320–1920px`), `0` console/page errors, `0` warnings, `0` failed requests.
- **Real disk DB verification:** Verified `PLS-20270120-BCT5ZP` persisted in `data/prem-appointments.sqlite` with history + `pending_provider` notifications; cleaned up synthetic rows (`REMAINING: 0`).

## 2. Issues Resolved
- **`PLS-008` (resolved locally):** Replaced browser-only enquiry simulation with a real validated SQLite-backed appointment request API, booking references, idempotency keys, atomic concurrency checks, lookup, reschedule, and cancel.

## 3. Remaining Open Blockers & Inherited Items
- **Production DB durability:** Vercel serverless `/tmp` SQLite is ephemeral — managed Postgres/Turso required before public launch.
- **Studio availability rules:** `is_live_slots_configured = 0` until studio confirms real hours/capacity/timezone.
- **Notifications (Phase 15):** Events persisted as `pending_provider` (no WhatsApp/email credentials configured yet).
- **Admin UI & SSO/RBAC (Phase 14):** Fail-closed `/api/admin/*` API ready; dashboard UI and session auth pending.
- **Bundle chunk warning:** `dist/assets/index-CPmN93AL.js` is `600.13 kB` raw (`181.19 kB` gzip) — route-level `React.lazy` splitting recommended in performance phase.
- **Inherited items:** Phase 03 `7/18` quota-blocked images, `ffmpeg` unavailable for `.mp4` transcoding, `PLS-001` (`vite@6.4.5`), `PLS-004` (`react-router`), `PLS-010` (static host security headers), `PLS-026`/`PLS-030`, `PLS-029`, `PLS-032`–`PLS-035`, Playwright Chromium only, no Lighthouse run claimed, no public deployment, no Git repo initialized.
