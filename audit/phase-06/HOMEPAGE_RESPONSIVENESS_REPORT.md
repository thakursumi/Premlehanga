# Phase 06 — Homepage Responsiveness Report

Tested in **Playwright Chromium** across all **13 required viewport widths** (`320px` through `2560px`) against `http://127.0.0.1:4198/` with `prem-intro-seen = '1'`.  
*Note: Only Playwright Chromium was tested; physical iOS, Android, Firefox, and Safari/WebKit devices were not tested in this environment.*

## 1. 13-Width Sweep Results
| Width (px) | Overflow | `docW` / `winW` | `scrollHeight` (px) | Collection Grid (`rowTops`) | Carousel Card Width (px) | Carousel Scrollable |
| --- | --- | --- | --- | --- | --- | --- |
| `320` | `false` | `320 / 320` | `14,107` | 1-col (`1466, 1944, 2439, 2917`) | `230` (`82%` peek) | `true` |
| `360` | `false` | `360 / 360` | `14,469` | 1-col | `262` (`82%` peek) | `true` |
| `375` | `false` | `375 / 375` | `14,654` | 1-col | `275` (`82%` peek) | `true` |
| `390` | `false` | `390 / 390` | `14,866` | 1-col | `287` (`82%` peek) | `true` |
| `414` | `false` | `414 / 414` | `15,018` | 1-col | `307` (`82%` peek) | `true` |
| `480` | `false` | `480 / 480` | `15,638` | 1-col | `361` (`82%` peek) | `true` |
| `768` | `false` | `768 / 768` | `11,442` | 2×2 (`1110, 1110, 1665, 1665`) | `214` (2-up) | `true` |
| `820` | `false` | `820 / 820` | `11,605` | 2×2 | `230` (2-up) | `true` |
| `1024` | `false` | `1024 / 1024` | `12,413` | 2×2 | `291` (3-up) | `true` |
| `1280` | `false` | `1280 / 1280` | `9,048` | 4-col (`1235×4`) | `270` (4-up + scroll) | `true` |
| `1440` | `false` | `1440 / 1440` | `9,348` | 4-col (`1252×4`) | `306` (4-up + scroll) | `true` |
| `1920` | `false` | `1920 / 1920` | `9,932` | 4-col (`1357×4`) | `402` (4-up + scroll) | `true` |
| `2560` | `false` | `2560 / 2560` | `9,932` | 4-col (`1357×4`) | `402` (4-up + scroll) | `true` |

## 2. Height Comparison (`1440px` Desktop)
| Milestone | Height | Delta vs Phase 01 |
| --- | --- | --- |
| Phase 01 baseline | `10,174px` | — |
| Phase 02 design system | `9,877px` | `−297px` (`−2.9%`) |
| **Phase 06 homepage** | **`9,348px`** | **`−826px` (`−8.1%`)** |

## 3. Breakpoint Behavior Verified Visually
Captured and visually inspected via `read_file` in `scratch/p6shots/`:
- **`p6-home-1440-full.png` & 9 targeted section crops (`p6-sec-*.png`):** All bands balanced, Alternating Burgundy × Ivory × Parchment × Royal Wine × Warm White surfaces clearly separated, zero clipped text, zero orphan rows, aligned Occasion Ledger columns (`172px` right track), single-line Bridal disclosure.
- **`p6-home-2560.png`:** Centered container scales gracefully with no stretched photography.
- **`p6-home-768.png`:** Clean 2-column tablet hero adaptation; no overlap.
- **`p6-home-390.png`, `p6-home-390-full.png`, `p6-home-320.png`:** Single-column mobile stack, `82%` horizontal Featured peek invites natural swiping, comfortable button sizing and padding, zero horizontal overflow.

## 4. Accessibility & Typography Metrics (`1440px`)
- Minimum visible text inside `<main>`: **`>= 12px`** (`minFontSizes: []`).
- Scroll reveal stability: `stuckHidden: []` (all revealed media sections settle at `opacity: 1`).
- Anchor scroll margin: `scroll-margin-top: 90px` prevents sticky header overlap when jumping to `#world` or `#appointment`.
- All carousel arrows, wishlist toggles, and mobile controls meet `>= 44×44px` hit areas.
