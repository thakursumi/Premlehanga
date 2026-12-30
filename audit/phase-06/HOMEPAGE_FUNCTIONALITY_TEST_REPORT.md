# Phase 06 — Homepage Functionality Test Report

Executed automated unit tests (`node --test`), production build (`vite build`), Playwright E2E suite (`19` tests), and standalone Chromium verification (`verify_p6.mjs`).

## 1. Automated Test Results
| Suite | Command | Result | Duration |
| --- | --- | --- | --- |
| Unit validation | `npm run test:unit` | **6 / 6 passed** | `98.5ms` |
| Production build | `npm run build` | **Passed** (`index-DKW8fe6R.css 114.18 kB`, `index-CuXZc5ft.js 511.65 kB`) | `2.18s` |
| Playwright E2E | `npm run test:e2e` | **19 / 19 passed** | `38.2s` |
| 13-width + visual script | `node .../scratch/verify_p6.mjs` | **Passed (`0` errors, `0` warnings, `0` overflow)** | `~16s` |

## 2. Homepage-Specific Functional Checks Verified
| Check | Method | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| Featured product count matches DOM | E2E #12 | `05 ILLUSTRATIVE LOOKS` for `5` cards | Matches exactly | PASS |
| FeaturedCarousel bounds & scrolling | E2E #18 + `verify_p6.mjs` | Prev disabled at start, next enabled; click next advances `scrollLeft` & flips bounds | `scrollLeft: 0 → 330`, `prevDisabled: false`, `nextDisabled: true` | PASS |
| FeaturedCarousel card alignment | `verify_p6.mjs` | Equal card width & row top (zero orphan row) | 5× `306px`, all `top: 2353` | PASS |
| Occasion Ledger links | E2E #18 | 4 links pointing to valid `/collections/*` slugs | All 4 matched | PASS |
| Homepage primary CTAs | E2E #18 | Valid routes / `instagram.com/premlehangastudio` | All 6 verified | PASS |
| Lookbook preview lazy media guard | E2E #18 + `verify_p6.mjs` | 3 videos, `preload="none"`, `autoplay: false`, `0` `.mp4` requests | Verified (`mp4Reqs: []`) | PASS |
| Embedded `#appointment` form validation | E2E #18 | Rejects whitespace & bad phone/past date; no `.request-ready` | `.form-error-summary` shown, `.request-ready` count `0` | PASS |
| Wishlist sync from homepage carousel | E2E #18 | Clicking heart updates header count to `Wishlist, 1 saved item` | Updated cleanly | PASS |
| Console / page / network health | `verify_p6.mjs` | Zero errors, warnings, failed requests, broken images | All empty arrays (`[]`) | PASS |

## 3. Flake Diagnosed & Fixed During Phase 06
During the initial Phase 06 run, E2E test #3 (`collection search, filtering, sorting and reset work`) failed once when `input.fill('nothing matches')` raced React committing `urlSearch` (`Rose Gold`) into `#collection-search`. Re-running 3× passed 3/3. Added an explicit `await expect(page.getByLabel('Search the collection preview')).toHaveValue('Rose Gold')` sync check in `e2e/site.spec.js` and also fixed `SearchOverlay.jsx` matching-collection chips to use `closeForNavigation` instead of `onClose` so focus restore never races navigation. Final full run: **19 / 19 passed**.
