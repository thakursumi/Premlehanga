# 07 — Regression Test Baseline

**Phase:** 01 of 20  
**Testing Stack Added/Extended:**
- **Unit tests (NEW, zero new dependencies):** `tests/validation.test.mjs` via Node 20 built-in `node:test` + `node:assert/strict` (`npm run test:unit`).
- **E2E regression tests (EXTENDED):** `e2e/site.spec.js` via existing `@playwright/test` (`npm run test:e2e`).

---

## 1. Baseline vs Post-Phase-01 Test Inventory

### Baseline (before Phase 01 changes)
- Unit tests: **0** (no runner configured)
- Playwright E2E tests (`e2e/site.spec.js`): **11 passed / 0 failed** (25.8s)
  - Note: baseline E2E suite did **not** test invalid phone rejection, whitespace-only name/occasion rejection, featured product count parity, single-image lightbox controls, all 4 collection slugs, all 5 product slugs, or invalid collection/product slugs — which allowed `PLS-002`, `PLS-003`, `PLS-011`, and `PLS-012` to pass silently.

### Post-Phase-01 Regression Baseline
1. **Unit tests (`npm run test:unit`):** **6 / 6 passed** (`97.7ms`)
   - `HTML5 PHONE_PATTERN compiles cleanly with the Unicode sets (v) flag`
   - `isValidPhoneNumber rejects invalid and accepts international formats`
   - `isValidIsoDate validates calendar dates strictly`
   - `normalizeEnquiryForm trims and collapses internal whitespace while keeping note newlines`
   - `validateEnquiryForm rejects whitespace-only name, occasion, bad phone and past date`
   - `validateEnquiryForm accepts today and trimmed valid values`

2. **Playwright E2E tests (`npm run test:e2e`):** **14 / 14 passed** (`32.0s`)
   - `all public routes render and deep links refresh` *(expanded from 9 to all 18 routes: `/` + `/collections` + 4 collection slugs + invalid collection + 5 product slugs + invalid product + `/lookbook` + `/our-story` + `/contact` + `/wishlist` + `/not-a-real-route`)*
   - `collection and product navigation supports browser back and forward`
   - `collection search, filtering, sorting and reset work`
   - `wishlist stays in local storage and updates the header count`
   - `viewing form prepares a request without claiming a booking`
   - `lookbook lightbox supports next, previous and Escape`
   - `videos stay idle until played and only one plays per gallery`
   - `mobile navigation and key widths do not overflow`
   - `contact page form remains within mobile viewport widths`
   - `secondary routes stay within responsive viewport widths`
   - **`viewing form rejects invalid and whitespace-only values and normalizes valid notes` *(NEW)***
   - **`homepage featured count matches rendered products` *(NEW)***
   - **`single-image product lightbox hides next and previous controls` *(NEW)***
   - `representative desktop and mobile views render cleanly`

3. **Production preview build verification (`vite preview` serving `dist/` on `127.0.0.1:4198`):**
   - All 15 public routes + `/not-found` rendered with `pageErrors: []`, `consoleErrors: []`, `failedReqs: []`
   - Homepage featured label: `"05 ILLUSTRATIVE LOOKS"` matching `5` rendered cards
   - Single-image product lightbox: `0` Previous buttons, `0` Next buttons
   - HTML5 phone `patternMismatch` on `"not-a-phone"`: `true` (Unicode Sets `v` flag `SyntaxError` resolved)

---

## 2. How to Run the Regression Suite

```sh
# Fast pure-logic unit tests
npm run test:unit

# Full Chromium E2E suite (auto-starts Vite dev server on 127.0.0.1:5173)
npm run test:e2e

# Production build check
npm run build
```

---

## 3. Recommended Tests for Future Phases

- **Phase 02:** Add scroll-restoration E2E assertion (scrolling `/` to `2400px` and navigating to `/product/:slug` resets `scrollY` to `0`), ESLint check in `package.json`, and fix `e2e/site.spec.js` screenshot paths to write under `test-results/` rather than `/tmp/`.
- **Phase 03:** Add automated WCAG contrast, minimum font size (`>=12px` UI, `>=16px` mobile inputs), and touch-target (`>=44×44px`) assertions (e.g., via `@axe-core/playwright`).
- **Phase 04:** Add mobile drawer offset/scroll-lock and hero portrait initial-paint visibility assertions, plus active nav link assertions for all 4 collection slugs.
- **Phase 08:** Add Lookbook media error-fallback tests, Lightbox keyboard focus-trap/focus-return tests, and `ProductPage` clipboard failure feedback tests.
- **Phase 14–16:** Add API/contract and integration tests for real appointment submission, rate limiting, server-side validation, and studio management workflows (never hitting live prod customers).
