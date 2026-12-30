# Phase 06 — Homepage Visual Asset Report

Verified against `http://127.0.0.1:4198/` at `1440×900` (`report.json`). **15 visible `<img>` elements loaded, `0` broken images, `0` `.mp4` network requests on initial load.**

## 1. Rendered Image Matrix (`1440×900`)
| Slot | Delivered Asset | Natural Size | Rendered Size | Classification | Notes |
| --- | --- | --- | --- | --- | --- |
| Header Logo | `prem-logo.svg` | `150×150` | `46×46` | Existing studio logo | Preserved (`#061629` bg noted in `PLS-033`) |
| Hero Slide 01 | `hero-crimson-bridal-640w.avif` | `519×693` | `490×653` | Phase 03 concept | Only initial hero slide preloaded & requested |
| Collection 01 | `bridal-lehengas-cover-420w.avif` | `331×441` | `303×404` | Phase 03 concept | Distinct card visual |
| Collection 02 | `wedding-couture-cover-420w.avif` | `331×441` | `303×404` | Phase 03 concept | Distinct card visual |
| Collection 03 | `reception-edits-cover-420w.avif` | `331×441` | `303×404` | Phase 03 concept | Distinct card visual |
| Collection 04 | `sarees-occasion-cover-420w.avif` | `331×441` | `303×404` | Phase 03 concept | Distinct card visual |
| Featured 01 | `crimson-bridal-ensemble-01-420w.avif` | `316×422` | `306×419` | Phase 03 concept | Sharp studio lookbook |
| Featured 02 | `ivory-embroidered-lehenga-01-420w.avif` | `316×422` | `306×419` | Phase 03 concept | Sharp studio lookbook |
| Featured 03 | `rose-gold-occasion-edit-01-420w.avif` | `316×422` | `306×419` | Phase 03 concept | Sharp studio lookbook |
| Featured 04 | `prem-reel-02-poster.jpg` | `640×1138` | `306×419` | Preserved supplied still | Waiting for Phase 03 quota reset |
| Featured 05 | `prem-reel-05-poster.jpg` | `640×1138` | `306×419` | Preserved supplied still | Waiting for Phase 03 quota reset |
| Bridal Editorial | `bridal-edit-ivory-640w.avif` | `490×653` | `490×653` | Phase 03 concept | Reused from Hero Slide 02 (non-adjacent) |
| Craftsmanship Macro | `story-zardozi-macro-640w.avif` | `490×653` | `490×613` | Phase 03 concept | Distinct macro textile visual |
| Brand Introduction | `editorial-world-drape-640w.avif` | `440×586` | `440×587` | Phase 03 concept | Reused from Hero Slide 04 (non-adjacent) |
| Footer Logo | `prem-logo.svg` | `150×150` | `62×62` | Existing studio logo | Preserved |

## 2. Lookbook Preview Videos
| Video | Poster | `preload` | `autoplay` | Rendered Size (`1440px`) | Initial `.mp4` Requests |
| --- | --- | --- | --- | --- | --- |
| Reel 01 (`videoClips[0]`) | Present | `none` | `false` | `411×730` | `0` |
| Reel 04 (`videoClips[3]`) | Present | `none` | `false` | `411×730` | `0` |
| Reel 05 (`videoClips[4]`) | Present | `none` | `false` | `411×730` | `0` |

## 3. Documented Asset Reuse & Quota Limitations
Due to the Phase 03 upstream `gemini-nano-banana-3` **`HTTP 429 RESOURCE_EXHAUSTED`** block (`7/18` images remaining; prompts documented in `audit/phase-03/PHASE_03_IMAGE_GENERATION_REPORT.md`), no new AI image generation was triggered in Phase 06.
- **Controlled non-adjacent reuse:** `bridal-edit-ivory` (Bridal Editorial / Hero Slide 02), `reception-edits-cover` (Collection 03 / Hero Slide 03), and `editorial-world-drape` (Brand Intro / Hero Slide 04) appear in non-adjacent bands so initial scroll never shows duplicate imagery side-by-side.
- **Explore by Occasion** deliberately uses a typographic 4-row ledger instead of duplicating 4 collection covers a second time.
- **Products 04 & 05** retain preserved supplied video stills (`prem-reel-02-poster.jpg`, `prem-reel-05-poster.jpg`) until studio photography or fresh concept generation is authorized after quota reset.
- All AVIF variants deliver crisp aspect-matched dimensions (`~1.0–1.1×` intrinsic-to-rendered ratio at `1x` DPR) with WebP and MozJPEG fallbacks inside `<picture>`.
