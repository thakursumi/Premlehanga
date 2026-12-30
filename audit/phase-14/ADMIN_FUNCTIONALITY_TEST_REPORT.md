# Admin Functionality Test Report — Prem Lehanga Studio (Phase 14)

## 1. Automated Unit, Security, RBAC & API Suite (`npm run test:unit`)

- **Result:** **30 / 30 passed** (`0` failed, `1,470.89ms`).
- Includes all 24 pre-existing Phase 01–13 tests plus 6 new Phase 14 suites in `tests/adminApi.test.mjs`:
  1. Salted `scrypt` password hashing & verification (`timingSafeEqual`).
  2. Spreadsheet CSV formula injection neutralization (`=`, `+`, `-`, `@`, RFC 4180 quoting).
  3. Magic-byte MIME sniffer rejecting spoofed text and recognizing real PNG.
  4. Fail-closed **HTTP 503** before any admin user or `APPOINTMENT_ADMIN_TOKEN` is provisioned.
  5. Owner login setting `HttpOnly; SameSite=Lax` cookie, `/me` check, CSRF header enforcement (**HTTP 403** when missing), last-active-Owner deactivation block (**HTTP 409**), and server-side logout invalidation (**HTTP 401** after logout).
  6. Backend RBAC across `owner`, `studio_manager`, `catalogue_manager`, and `viewer`; draft product hidden from `/api/public/catalog` and rejected by `POST /api/appointments` (`400`); spoofed upload rejected (`400`); valid PNG uploaded & served (`200`, `image/png`); published product synced publicly & accepted by `POST /api/appointments` (`201`); delete protection on referenced media (`409`) then clean delete (`200`); CSV export neutralizes `=Formula Name` → `'=Formula Name`; audit logs contain zero plaintext passwords.

## 2. Playwright End-to-End Admin Test (`e2e/site.spec.js`)

- **Result:** **Passed** (`10.8s`, Chromium; uses ephemeral `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` env vars — zero credentials hardcoded in source).
- Verified sequence:
  1. Unauthenticated `/admin/dashboard` redirects to `/admin/login`.
  2. Unauthenticated `GET http://127.0.0.1:3001/api/admin/dashboard` returns `401` or `503`.
  3. Real sign-in succeeds → redirects to `/admin/dashboard`.
  4. Create & publish live product (`e2e-sync-*`) via `/admin/products` modal.
  5. Public `/product/e2e-sync-*` immediately renders the newly published product.
  6. Archiving the product removes it immediately (`/product/e2e-sync-*` shows branded 404).
  7. Sign out clears session and subsequent `/admin/appointments` redirects back to `/admin/login`.

## 3. 14-Route × 7-Viewport Sweep & Visual QA (`scratch/verify_p14.mjs`)

- **Matrix:** 14 authenticated admin routes × `[360, 390, 768, 1024, 1280, 1440, 1920]` = **98 viewport checks**.
- **Horizontal Overflows:** **0 / 98**.
- **Page Errors:** **0**.
- **Console Errors:** 1 expected `401 (Unauthorized)` from the initial unauthenticated `/api/admin/auth/me` session probe on `/admin/login` before signing in.
- **Visual Polish Applied After Screenshot Inspection:**
  1. Desktop `.adm-kpi-grid` changed from `auto-fit` (`6+2` orphan row) to balanced `repeat(4, minmax(0, 1fr))` (**4×2** grid), `2` columns `<= 1024px`, `1` column `<= 400px`.
  2. Mobile `.adm-sidebar` gained `visibility: hidden` when closed (`<= 860px`) so it cannot flash or receive focus off-canvas.
  3. `.adm-toolbar .adm-input` widened (`min-width: 245px`) with concise `"Search ref, name, occasion"` placeholder (no truncation).
  4. `.adm-badge` styled with `text-transform: capitalize` (`published` → `Published`).
  5. Zero-count `.adm-bar-fill` widths set to `0%` (removed stray `2px` dots on empty bars).
- Re-built and re-verified screenshots (`dashboard-1440.png`, `dashboard-390.png`, `appointments-1440.png`, `products-1440.png`).

## 4. Database Hygiene After QA

Temporary QA owner account, synthetic appointments, `e2e-sync-*` product, and QA audit entries were deleted immediately after tests completed:

```
CLEANUP_DONE { admins: 0, products: 5, appointments: 0, auditLogs: 0 }
```

## 5. Testing Scope Limitations

- Verified on Playwright **Desktop Chromium** with responsive viewport resizing only — real iOS Safari, Android Chrome, desktop Safari, and Firefox devices were not tested.
- No Lighthouse audit was run during Phase 14.
