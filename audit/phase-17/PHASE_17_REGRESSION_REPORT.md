# Phase 17 Regression Report — Prem Lehanga Studio

## 1. Post-Fix Verification Matrix

| Check | Result | Details |
| --- | --- | --- |
| `npm run build` | **Passed (`5.73s`)** | `AdminApp-BaoEm718.css` (`3.50 kB` gzip), `AdminApp-D5V7OOM7.js` (`23.87 kB` gzip), `index-C96BUSte.css` (`27.48 kB` gzip), `index-Lps-k74z.js` (`192.33 kB` gzip). |
| `npm run test:unit` | **37 / 37 passed** | All validation, catalogue, discovery, wishlist, booking, admin RBAC, and notification suites green. |
| `npm run test:e2e` | **26 / 26 passed (`1.2m`)** | Every public route, interactive flow, booking submit/lookup/cancel, Admin product sync/logout, FAQ, policy drafts, and footer links green. |
| Chromium 444-Check Responsive Audit (`after`) | **0 overflows / 0 broken / 0 page errors** | `0` mobile inputs `< 16px` (public & admin); `0` admin labels `< 11px`; `0` clipped public controls. |
| Database Hygiene | **Spotless** | Ephemeral QA owner & audit rows deleted automatically after run. |

## 2. Documented Remaining Limitations

- Automated Firefox and WebKit execution blocked by local Playwright browser cache revision mismatch (`firefox-1572`/`webkit-2388` installed vs `firefox-1555`/`webkit-2370` required by `@playwright/test@1.64.1`).
- Physical iOS Safari, Android Chrome, and desktop Safari/Firefox devices not tested; Lighthouse not run.
- All inherited Phase 03–16 prerequisites (serverless DB/storage/cron migration, live Resend/Meta WhatsApp setup, studio owner confirmations, legal policy reviews, `PLS-001`, `PLS-004`, `PLS-010`, `PLS-026`, `PLS-029`, `PLS-030`, `PLS-032`–`035`, `ffmpeg`, `7/18` quota-blocked images) remain open.
