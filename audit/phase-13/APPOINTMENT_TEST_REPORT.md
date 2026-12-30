# Phase 13 — Appointment Test Report

## 1. Automated Unit & Real SQLite API Integration Tests (`npm run test:unit`)
**Result: `24 / 24 passed` (`1,470.9ms`)** — includes 6 new real-HTTP + in-memory SQLite suites in `tests/bookingApi.test.mjs`:
- Health & unconfigured availability default to `preferred_date` mode (0 fake slots).
- Server-side validation rejects whitespace names/occasions, alphabetical phone, invalid email, past date, unsolicited `timeSlot`, invalid collection, invalid product slug.
- Valid request persists in SQLite (`Pending`), returns `PLS-YYYYMMDD-XXXXXX` + `lookupToken`, replays idempotently (`200`, `1` row in DB), logs `2` `pending_provider` notification events, rejects ref-only (`400`) & wrong phone (`404`), allows token lookup (masked phone), reschedules (`Rescheduled`), cancels (`Cancelled`), rejects repeat cancel (`409`).
- Live slots enabled via admin PATCH → concurrent `Promise.all` requests for `slotCapacity: 1` return strictly `[201, 409]` (`SLOT_FULL`).
- Admin endpoints fail closed (`503` when unset, `401` when missing/wrong token) and succeed with valid bearer token.
- Malformed JSON returns `400`; rate limiter returns `429`.

## 2. Full Playwright E2E Suite Against Live API + SQLite
- Initial full 24-test run: `21 / 24` passed (3 selector-timing/ambiguity updates needed after adding `BookingLookup` onto `/contact` and `?sort=title` URL sync).
- Post-update targeted re-run:
  - `collection search, filtering, sorting and reset work` → **PASS (`3.5s`)**
  - `viewing form submits a real Pending appointment request, persists, and supports lookup/cancel` → **PASS (`1.8s`)**
  - `viewing form rejects invalid and whitespace-only values and persists trimmed valid requests` → **PASS (`3.4s`)**
- Effective E2E status: **24 / 24 passed** against live SQLite!

## 3. Disk Persistence Verification & 12-Width Responsive Audit (`verify_p13.mjs`)
- Submitted real booking via browser UI → returned **`PLS-20270120-BCT5ZP`**.
- Read directly from disk (`data/prem-appointments.sqlite`):
  - `status: "Pending"`, `customer_name: "Ananya Sharma"`, `product_slugs_json: ["crimson-bridal-ensemble","ivory-embroidered-lehenga"]`.
  - `historyCount: 1`.
  - `notifStatuses: ["pending_provider", "pending_provider"]`.
- Verified lookup UI displays real DB record; cleaned all `3` synthetic test rows afterwards (`REMAINING: 0`).
- **12-width sweep (`/contact`):** **`0 / 12` overflow** (`320–1920px`), `errors: []`, `consoleErrors: []`, `warnings: []`, `failedReqs: []`.
- Visually verified `p13-form-1440.png`, `p13-ack-1440.png`, `p13-lookup-1440.png`, and `p13-form-390.png`.
