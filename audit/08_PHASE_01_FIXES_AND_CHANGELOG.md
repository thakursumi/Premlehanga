# 08 — Phase 01 Fixes & Changelog

**Phase:** 01 of 20  
**Guiding Rule:** Surgical, low-risk functional bug fixes and regression protection only — **no** brand palette change, **no** major UI redesign, **no** deleted functionality, **no** fabricated business data, **no** public deployment.

---

## 1. Summary of Verified Fixes Implemented

| Issue ID | Fix Summary | Verification |
| --- | --- | --- |
| `PLS-002` | Fixed invalid phone `pattern="[0-9+() .-]{7,24}"` that threw a Chromium `SyntaxError` under the HTML5 `v` flag and silently disabled validation. Added `PHONE_PATTERN` (compiles cleanly under `v` flag) and `isValidPhoneNumber` requiring valid chars, optional single leading `+`, balanced parentheses, and `7–15` digits (preserving international formats like `+91 98765 43210`, `+1 (415) 555-0199`, `+44 (0) 20 7946 0958`, `0044 ...`, dots, hyphens, spaces). | Unit test + Playwright E2E (`not-a-phone`, `-------`, `+91 1234` rejected; 0 console errors) |
| `PLS-003` | Rejected whitespace-only `name` and `occasion` inputs; added `normalizeSingleLine`, `normalizeNote`, `normalizeEnquiryForm`, and `validateEnquiryForm` (preserving past-date check and strict calendar date check); switched `<form>` to `noValidate` with accessible inline errors (`aria-invalid`, `aria-describedby`, `role="alert"`, error summary, focus to first invalid field); prevented invalid input from generating an enquiry note; trimmed & normalized values in generated notes; added accessible clipboard failure message. | Unit test + Playwright E2E |
| `PLS-011` | Replaced hardcoded `"04 ILLUSTRATIVE LOOKS"` in `HomePage.jsx` with dynamic count derived from `products.length` (`05 ILLUSTRATIVE LOOKS` for 5 items, proper singular/plural). | Playwright E2E (`homepage featured count matches rendered products`) |
| `PLS-012` | Guarded `Lightbox.jsx` with `const hasMultiple = items.length > 1` so `Previous image` and `Next image` controls are hidden and `ArrowLeft`/`ArrowRight` handlers are disabled for single-image galleries (`ProductPage`), while preserving full navigation on multi-image galleries (`LookbookPage`). | Playwright E2E (`single-image product lightbox hides next and previous controls` + existing lookbook lightbox test) |

---

## 2. Exact Files Created & Modified

### Created
- `src/utils/validation.js` — pure validation and normalization module for enquiry forms (`PHONE_PATTERN`, `normalizeSingleLine`, `normalizeNote`, `normalizePhone`, `isValidPhoneNumber`, `isValidIsoDate`, `normalizeEnquiryForm`, `validateEnquiryForm`).
- `tests/validation.test.mjs` — Node built-in unit tests for validation and normalization edge cases.
- `audit/01_PROJECT_ARCHITECTURE.md`
- `audit/02_COMPLETE_ROUTE_INVENTORY.md`
- `audit/03_FUNCTIONALITY_VERIFICATION.md`
- `audit/04_UI_UX_ISSUE_REGISTER.md`
- `audit/05_RESPONSIVENESS_AUDIT.md`
- `audit/06_SECURITY_AND_TECHNICAL_AUDIT.md`
- `audit/07_REGRESSION_TEST_BASELINE.md`
- `audit/08_PHASE_01_FIXES_AND_CHANGELOG.md`
- `audit/09_PHASE_02_READINESS_REPORT.md`

### Modified
- `src/components/EnquiryForm.jsx` — integrated `validation.js`, accessible inline validation feedback, error summary, first-invalid focus management, input normalization on submit, preserved existing `role="status"` disclosure & Instagram CTA, and added clipboard failure alert.
- `src/pages/HomePage.jsx` — derived featured looks label from `products.length`.
- `src/components/Lightbox.jsx` — hid prev/next arrows and disabled ArrowLeft/ArrowRight when `items.length <= 1`.
- `src/styles.css` — added minimal `.form-error-summary`, `.field-error`, and `[aria-invalid="true"]` rules using existing `--soft-gold` and `--ivory` brand tokens (`12px` readable font size; zero palette or layout changes).
- `e2e/site.spec.js` — expanded route coverage from 9 to all 18 routes/fallbacks and added 3 regression tests for Phase 01 fixes.
- `package.json` — added `"test:unit": "node --test tests/validation.test.mjs"` script (zero new dependencies installed).

### Built Output Updated
- `dist/` rebuilt cleanly via `npm run build`:
  - `dist/index.html` `1.50 kB` (`0.67 kB` gzip)
  - `dist/assets/index-BkIlD-W3.css` `65.15 kB` (`13.23 kB` gzip)
  - `dist/assets/index-BEzT8-AQ.js` `478.04 kB` (`149.98 kB` gzip)

---

## 3. Explicitly NOT Changed in Phase 01

- Brand color palette tokens (`#4c1024`, `#350d1b`, `#bc9564`, `#d9bc88`, `#f6f0e6`, `#ede3d4`, `#251b20`, `#241b1c`)
- Preview `noindex, nofollow`, `public/robots.txt`, and `public/sitemap.xml`
- Existing working routes, assets, videos, wishlist storage, search/filtering, and disclosures
- Dependency versions (no blind upgrades or breaking `npm audit fix`)
- Full appointment booking backend/database
- Major UI/typography/layout redesign
- Public deployment (`https://premlehanga.vercel.app/` untouched)
