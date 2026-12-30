# Phase 14 Regression Report — Prem Lehanga Studio

## 1. Public Storefront & API Regression Results

| Suite | Result | Details |
| --- | --- | --- |
| `npm run test:unit` (Phases 01–13 + 14) | **30 / 30 passed** | `tests/validation.test.mjs`, `catalogue.test.mjs`, `productDiscovery.test.mjs`, `wishlistStorage.test.mjs`, `bookingApi.test.mjs`, `adminApi.test.mjs` (`1,470.89ms`). |
| `npm run test:e2e` (Public Storefront tests #1–#24) | **24 / 24 passed** | All routes, deep links, back/forward, search/filter/sort, wishlist persistence/undo/multi-enquiry/cross-tab sync, real appointment submit/lookup/cancel, validation, hero carousel, homepage carousel, mega menu, mobile drawer, lookbook videos & theater modal, product detail galleries & lightbox focus trap (`PLS-023`). |
| `npm run test:e2e` (Admin test #25) | **1 / 1 passed** | Unauthenticated redirect & API fail-closed check, login, create/publish product, live storefront verification, archive removal, logout. |
| `npm run build` | **Passed** | Clean Vite production build (`AdminApp` code-split lazily; main public JS `606.08 kB` / `183.72 kB` gzip). |
| Admin 14-Route × 7-Viewport Sweep | **98 / 98 clean** | `0` horizontal overflows across `360–1920px`, `0` uncaught page errors. |

## 2. Preserved Phase 01–13 Safeguards

- Existing public routes, slugs, and custom 404 recovery states remain intact.
- Wishlist `localStorage` key (`prem-lehanga-studio-wishlist`) and legacy `string[]` support preserved; customer PII never touches wishlist storage.
- `robots` `noindex, nofollow` preview guard and concept/illustrative disclosures preserved.
- Appointment requests remain strictly `Pending` by default with `is_live_slots_configured = 0` until the studio confirms hours.
- Notification events stay honestly marked `pending_provider` (no fake email/WhatsApp sent claims).
- Bearer token auth (`APPOINTMENT_ADMIN_TOKEN`) remains backwards-compatible alongside Phase 14 cookie sessions.

## 3. Open Inherited & Phase 14 Documented Limitations

- **Deployment / Persistence:** Local SQLite (`data/prem-appointments.sqlite`) and local `data/uploads/` are not durable on Vercel serverless ephemeral `/tmp` — requires Postgres/Turso + S3/R2 before public serverless launch.
- **Rate Limiting:** In-memory IP limiter only (not distributed across serverless instances).
- **HTTPS Cookie Flag:** Local HTTP dev/preview omits `Secure`; production TLS proxy must set `x-forwarded-proto: https`.
- **Notifications & Password Recovery:** External WhatsApp/Email providers are not connected yet.
- **Phase 03–13 Inherited Items:** `7/18` quota-blocked images (`HTTP 429`), `ffmpeg` not installed (`38.48 MiB` `.mp4` masters), `PLS-001` (`vite@6.4.5`), `PLS-004` (`react-router` SSR), `PLS-010` (Vercel security headers), `PLS-026`/`PLS-030` (`noindex, nofollow`), `PLS-029` (`semver`), `PLS-032` (unused Tailwind v4 import), `PLS-033`/`PLS-034` (`prem-logo.svg` background, identical IG links), `PLS-035` (no ESLint/TS scripts), Vite `>500 kB` chunk warning, no Git repo, Chromium-only browser QA, no Lighthouse run.
