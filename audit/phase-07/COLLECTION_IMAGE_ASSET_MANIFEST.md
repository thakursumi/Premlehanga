# Phase 07 — Collection Image Asset Manifest

Verified against `http://127.0.0.1:4198/` at `1440×900` (`scratch/p7shots/report.json`). **Zero broken images, zero SVG placeholder canvases, and 4/4 unique category cover portraits verified.**

## 1. Hero & Mosaic Visuals
| Route | Image Asset | Natural → Rendered (`1440px`) | Priority / Loading | Status |
| --- | --- | --- | --- | --- |
| `/collections` mosaic #1 | `bridal-lehengas-cover-420w.avif` | `200×266 → 173×217` | `eager` / `fetchPriority="high"` | Phase 03 concept |
| `/collections` mosaic #2 | `wedding-couture-cover-420w.avif` | `200×266 → 173×217` | `eager` | Phase 03 concept |
| `/collections` mosaic #3 | `reception-edits-cover-420w.avif` | `200×266 → 173×217` | `lazy` | Phase 03 concept |
| `/collections` mosaic #4 | `sarees-occasion-cover-420w.avif` | `200×266 → 173×217` | `lazy` | Phase 03 concept |
| `/collections/bridal-lehengas` | `bridal-lehengas-cover-420w.avif` | `340×453 → 340×453` | `eager` / `fetchPriority="high"` | Unique cover 1/4 |
| `/collections/wedding-couture` | `wedding-couture-cover-420w.avif` | `340×453 → 340×453` | `eager` / `fetchPriority="high"` | Unique cover 2/4 |
| `/collections/reception-edits` | `reception-edits-cover-420w.avif` | `340×453 → 340×453` | `eager` / `fetchPriority="high"` | Unique cover 3/4 |
| `/collections/sarees-occasion-wear` | `sarees-occasion-cover-420w.avif` | `340×453 → 340×453` | `eager` / `fetchPriority="high"` | Unique cover 4/4 |

## 2. Catalogue Product Cards (`sizes` tuned in Phase 07)
| Product | Asset Delivered (`1440px`) | All Collections (`34vw`) | Category Single/Pair | Classification |
| --- | --- | --- | --- | --- |
| Crimson Bridal Ensemble | `crimson-bridal-ensemble-01-640w.avif` | `489×652 → 413×566` | `547×729 → 390×534` | Phase 03 concept |
| Ivory Embroidered Lehenga | `ivory-embroidered-lehenga-01-640w.avif` | `489×652 → 413×566` | `547×729 → 390×534` | Phase 03 concept |
| Rose Gold Occasion Edit | `rose-gold-occasion-edit-01-640w.avif` | `489×652 → 413×566` | `489×652 → 413×566` | Phase 03 concept |
| Midnight Wedding Ensemble | `prem-reel-02-poster.jpg` | `640×1138 → 413×566` | `640×1138 → 390×534` | Supplied video still |
| Blush Reception Ensemble | `prem-reel-05-poster.jpg` | `640×1138 → 413×566` | `640×1138 → 413×566` | Supplied video still |

## 3. Newly Generated Assets & Quota Status
**0 new images were generated in Phase 07** because the upstream `gemini-nano-banana-3` service remained quota-blocked from Phase 03 (`HTTP 429 RESOURCE_EXHAUSTED`, `7/18` remaining — including `collections-banner-hero`, `midnight-wedding-ensemble-01`, and `blush-reception-ensemble-01`). Replacing the `/collections` hero placeholder with the 2×2 photographic campaign mosaic eliminated placeholder visuals cleanly without burning quota or duplicating any single category cover.
