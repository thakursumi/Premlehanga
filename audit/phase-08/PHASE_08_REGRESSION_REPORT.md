# Phase 08 — Regression & Readiness Report

**Final Phase 08 Status:** `PASS WITH DOCUMENTED LIMITATIONS`  
**Local Preview URL:** `http://127.0.0.1:4198/`  
**Next Phase:** Phase 09 (not started — awaiting user authorization)

## 1. Automated Verification Summary
| Check | Command | Result |
| --- | --- | --- |
| CSS token integrity | Inline Node audit | `185` tokens defined, `0` undefined |
| Unit tests (`validation` + `catalogue` + `fixture24`) | `npm run test:unit` | **11 / 11 passed** (`110.3ms`) |
| Production build | `npm run build` | **Passed** in `3.05s` (`index-D0mj9WRE.css 134.67 kB`, `index-DGI7P5Pi.js 543.31 kB` / `166.49 kB` gzip) |
| Playwright E2E suite | `npm run test:e2e` | **21 / 21 passed** (`53.2s`) |
| 13-width + touch audit | `node .../scratch/verify_p8.mjs` | **Passed** (`0` console/page errors, `0` warnings, `0` failed reqs, `touchQvOpacity: 0.94`, `0/13` overflow) |

## 2. Preserved Phase 01–07 Guarantees
- All routes, product slugs, local wishlist data (`prem-lehanga-studio-wishlist`), header counter sync, mega menu, search overlay, mobile drawer, 4-slide hero campaign, Phase 06 homepage carousel, Phase 07 collection mosaic & sparse grids, `EnquiryForm` validation, `noindex, nofollow`, and honest disclosures remain intact and passing.
- Wishlist verified across homepage, collections, Quick View dialog, wishlist page, and header counter without triggering unwanted navigation.

## 3. Defects Caught & Fixed During Phase 08
1. Standard Levenshtein missed adjacent swaps → upgraded to bounded **Damerau-Levenshtein (OSA)** in `src/utils/catalogue.js`.
2. Special regex syntax (`[a](b).*`) stripped to single-letter tokens producing false positives → added syntax guard in `matchesSmartSearch`.
3. Hidden `1×1px` checkbox target → expanded `.facet-check input` to cover the full clickable row (`inset: 0`).
4. Grammar/screen-reader spacing on filter badge (`1 active filters`, `Collection1`) → fixed pluralization and added explicit spacing + `aria-label`.
5. `src/styles.css` legacy `.product-card__meta` rule overrode `discovery.css` column direction at `390px` → scoped `.product-card .product-card__meta`.
6. Desktop Quick View left a small parchment bottom strip and mobile Quick View pushed wishlist control to the fold edge → set `height: 100%` on `.image-picture`/`.image-asset` and tightened mobile framing (`max-height: 40vh`).

## 4. Remaining Open Limitations
- **Missing verified catalogue attributes:** `colors`, `fabric`, `occasion`, `embroidery`, `sizes`, `availability`, `customizable`, numeric `price`, `createdAt`, and secondary product images remain absent and intentionally hidden in UI until confirmed by Prem Lehanga Studio.
- **Phase 03 imagery quota block:** `7/18` images remain blocked by `HTTP 429 RESOURCE_EXHAUSTED` (Products 04–05 retain preserved supplied video stills).
- **Vite bundle chunk warning:** `dist/assets/index-DGI7P5Pi.js` is `543.31 kB` raw (`166.49 kB` gzip) — route-level `React.lazy` splitting strongly recommended in the performance phase.
- **Inherited technical items:** `PLS-001` (`vite@6.4.5`), `PLS-004` (`react-router`), `PLS-008` (backend appointment booking Phase 13+), `PLS-010` (missing live HTTP security headers), `PLS-023` (`Lightbox` focus trap/return), `PLS-026`/`PLS-030` (canonical/JSON-LD/OG pre-launch), `PLS-028` (`VideoGallery` `onError` / `ProductPage` clipboard alert), `PLS-029` (`semver`), `PLS-032` (unused Tailwind v4 import), `PLS-033`/`PLS-034` (`prem-logo.svg` `#061629` bg, unreferenced `favicon.svg`/`preview-card.svg`, identical Instagram links), `PLS-035` (no ESLint/TS scripts), unused legacy CSS rules in `src/styles.css`.
- **Testing scope:** Playwright Chromium only (physical iOS/Android, Safari/WebKit, Firefox untested), no Lighthouse score claimed, no public deployment performed, no Git repo initialized.
