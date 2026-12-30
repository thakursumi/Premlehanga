# Phase 08 — Catalogue Responsiveness Report

Tested in **Playwright Chromium** across all **13 required widths** (`320–2560px`) plus a dedicated **`hasTouch: true, isMobile: true`** touch context (`scratch/verify_p8.mjs`).  
*Physical iOS, Android, Safari/WebKit, and Firefox devices were not tested.*

## 1. 13-Width Sweep (`/collections`)
| Width (px) | Overflow | `docW` / `winW` | First Card Width (px) | Quick View Button Size (px) |
| --- | --- | --- | --- | --- |
| `320` | `false` | `320 / 320` | `280` | `260 × 44` |
| `360` | `false` | `360 / 360` | `320` | `300 × 44` |
| `375` | `false` | `375 / 375` | `335` | `315 × 44` |
| `390` | `false` | `390 / 390` | `350` | `330 × 44` |
| `414` | `false` | `414 / 414` | `374` | `354 × 44` |
| `480` | `false` | `480 / 480` | `211` | `191 × 44` |
| `768` | `false` | `768 / 768` | `218` | `198 × 44` |
| `820` | `false` | `820 / 820` | `234` | `214 × 44` |
| `1024` | `false` | `1024 / 1024` | `292` | `272 × 44` |
| `1280` | `false` | `1280 / 1280` | `365` | `345 × 44` |
| `1440` | `false` | `1440 / 1440` | `413` | `393 × 44` |
| `1920` | `false` | `1920 / 1920` | `541` | `521 × 44` |
| `2560` | `false` | `2560 / 2560` | `541` | `521 × 44` |

## 2. Touch & Visual Verification (`scratch/p8shots/`)
- **`touchQvOpacity: 0.94`** inside real `hasTouch: true` mobile context (`Quick view` visible without hover).
- **`p8-filters-1440.png`:** Clean expandable desktop Collection panel with full-row clickable checkboxes and honest verified-data note.
- **`p8-card-hover-1440.png`:** Crisp `QUICK VIEW` reveal over primary crimson portrait; zero decorative numbering; balanced baselines across 3 cards.
- **`p8-quickview-1440.png`:** Flush edge-to-edge portrait on left, serene editorial panel on right (parchment bottom gap fixed).
- **`p8-filter-drawer-390.png`:** Full-height mobile drawer with staged `CLEAR ALL` and `SHOW 5 DESIGNS` apply bar.
- **`p8-quickview-390.png`:** Entire dialog including `Save to your local wishlist` fits cleanly inside `390×844` without scrolling.
- **`p8-card-touch-390.png`:** Clean vertical metadata stack (`BRIDAL LEHENGAS` above `Crimson Bridal Ensemble`) fixed by scoping `.product-card .product-card__meta`.
