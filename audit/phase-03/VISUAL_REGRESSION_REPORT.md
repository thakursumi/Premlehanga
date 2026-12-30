# Visual Regression Report — Phase 03

**Phase:** 03 of 20 — Complete Website Imagery Transformation  
**Date:** 2026-12-30  
**Local Preview URL:** `http://127.0.0.1:4198/`  
**Verification Engine:** Headless Chromium via Playwright across `320`, `375`, `390`, `768`, `1024`, `1440`, `1920` px × 13 key routes.

---

## 1. Automated Visual & Performance Metrics

| Check | Result | Evidence |
| --- | :---: | --- |
| Console Errors | **PASS** | `errors: []` |
| JS Page Errors | **PASS** | `pageErrors: []` |
| Failed Network Requests | **PASS** | `failedReqs: []` |
| Broken Images on `/` | **PASS** | `brokenImgs: []` (`13/13` `<main>` images `complete: true`, `natW > 0`) |
| Horizontal Overflow (`320–1920px` × 13 routes = 91 checks) | **PASS** | `overflow: []` |
| Native AVIF Delivery Verified | **PASS** | **`avifLoaded: 25`** (`HTTP 200`, `.avif` served automatically from `<picture>`) |
| Hero LCP Immediate Paint | **PASS** | `wrapperOpacity: "1"`, `imgComplete: true`, `loading: "eager"`, `fetchPriority: "high"` |
| Desktop Hero Selected Variant (`1440px`) | **PASS** | `/images/campaigns/hero-crimson-bridal-640w.avif` (`54.1 KiB`) |
| Mobile Hero Selected Variant (`390px`) | **PASS** | `/images/campaigns/hero-crimson-bridal-420w.avif` (`25.8 KiB`, **`-96.6%`** vs master) |
| Collection & Product Cards Selected Variant (`1440px`) | **PASS** | `420w.avif` (`10.3–27.9 KiB` per card!) |
| Unit Tests (`npm run test:unit`) | **PASS (6 / 6)** | `98.6ms` |
| Playwright E2E Suite (`npm run test:e2e`) | **PASS (14 / 14)** | `34.8s` |
| Production Build (`npm run build`) | **PASS** | `dist/index.html` `1.53 kB` (`0.69 kB` gzip), `index-DG0HTS6J.css` `84.75 kB` (`14.91 kB` gzip), `index-W-1o9zbu.js` `489.84 kB` (`152.05 kB` gzip) |

---

## 2. Before vs. After Visual Impact

| Dimension | Phase 01/02 Baseline | Phase 03 Verified |
| --- | --- | --- |
| Homepage visual duplication | 16 visual slots sharing **6** stills (`prem-reel-04-poster.jpg` × 4) | **Hero, World, all 4 Collections, Bridal Edit, Story Interlude, and Products 01–04 are all unique** (only Product 05 shares `prem-reel-05-poster.jpg` pending quota reset) |
| Collection covers | 4 video frame screenshots | **4 unique museum-grade editorial portraits** |
| Product 01–03 imagery | Video frame screenshots | **Cohesive studio lookbook portraits** on warm ivory/stone backdrops |
| Product 04–05 imagery | Video frame screenshots | **Preserved existing video stills** *(blocked by HTTP 429 quota for AI replacement)* |
| `/collections` SVG placeholder caption | Misleading `"USER-SUPPLIED STUDIO IMAGE"` | Honest `"Illustrative placeholder · official banner pending"` |
| Hero initial opacity flash | `<Reveal delay={0.12}>` caused blank burgundy frame | **`opacity: 1` immediately** with `loading="eager"`, `fetchPriority="high"`, `decoding="sync"` |
| Responsive image `srcset` | `0` images with `srcset` | **11/11 new editorial assets** ship AVIF + WebP + MozJPEG (`420w`, `640w`, `864w`) |
| Footer texture | Solid `#2A0714` | Subtle `burgundy-jaali-weave.svg` geometric overlay |
| Disclosures | Honest preview captions | Updated to explicitly mark AI assets as **`EDITORIAL CONCEPT VISUAL`** |

---

## 3. Visual Observations Noted for Future Polish

1. On `p3-home-1440-full.png`, `bridal-edit-ivory` (`#641C35` Royal Wine band) and `ivory-embroidered-lehenga-01` (Product 02) both feature ivory embroidered lehengas — visually cohesive, though swapping `bridal-edit-ivory` or using `story-atelier-silhouette` post-quota will heighten visual variety.
2. Product 04 (`prem-reel-02-poster.jpg`) and Product 05 (`prem-reel-05-poster.jpg`) show a noticeable photography-style shift compared to the cohesive studio lookbook backgrounds of Products 01–03 — resolved immediately once the remaining 2 product portraits are generated post-quota reset (or replaced with studio photography).
3. On `p3-home-1440.png`, the vertical `hero__visual` right-hand side caption sits crisply beside the champagne offset frame; on `p3-product-1440.png`, framing keeps the bride's full maang-tikka, face, blouse, and embroidered skirt intact with generous headroom.
4. Real iOS Safari / Android Chrome / Firefox / WebKit devices remain untested; all automated checks ran in Playwright Chromium.
