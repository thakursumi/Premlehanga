# Image Optimization Report — Phase 03

**Phase:** 03 of 20  
**Toolchain:** `sharp` (installed exclusively in scratch directory outside repo — zero `package.json` or lockfile bloat)  
**Pipeline Script:** `scratch/imgtool/optimize.mjs`  
**Delivery Component:** [ImageAsset.jsx](file:///Users/sumitthakur/Desktop/OOPs%20we%20did%20it/Prem%20Lehanga/src/components/ImageAsset.jsx) (`<picture>` with AVIF + WebP + progressive MozJPEG `srcSet`, `sizes`, intrinsic `width`/`height`, `loading`, `fetchPriority`, `decoding`, and error fallback state)

---

## 1. Aggregate Compression Results (11 Generated Masters)

| Format / Delivery Tier | Total Bytes | Size | Reduction vs. Masters |
| --- | ---: | ---: | ---: |
| **Original Masters (`864×1152` JPEG, kept in `assets-masters/` only)** | `7,927,492 B` | **`7.56 MiB`** | Baseline |
| **Responsive `864w` AVIF (`q=58, effort=5`)** | `827,276 B` | **`807.9 KiB`** | **`-89.6%`** |
| **Responsive `420w` Mobile AVIF (`q=58, effort=5`)** | `239,268 B` | **`233.7 KiB`** | **`-97.0%`** |
| **Responsive `864w` WebP (`q=78, effort=5`)** | `1,091,876 B` | **`1,066.3 KiB`** | **`-86.2%`** |
| **Responsive `864w` MozJPEG progressive (`q=82`)** | `1,400,405 B` | **`1,367.6 KiB`** | **`-82.3%`** |

*(Total `dist/images/` on disk across ALL 99 raster variants + 1 SVG texture = `6,238,090 B` / `5.95 MiB`. Any individual browser downloads **only 1** matching size & format per slot!)*

---

## 2. Per-Asset Byte Breakdown

| Asset | Master (`864×1152`) | AVIF `420w` | AVIF `640w` | AVIF `864w` | WebP `864w` | JPEG `864w` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `campaigns/hero-crimson-bridal` | `758.9 KiB` | `25.8 KiB` | `54.1 KiB` | `87.5 KiB` | `111.0 KiB` | `142.4 KiB` |
| `campaigns/bridal-edit-ivory` | `614.5 KiB` | `14.1 KiB` | `31.0 KiB` | `53.9 KiB` | `63.4 KiB` | `92.9 KiB` |
| `campaigns/editorial-world-drape` | `715.3 KiB` | `22.8 KiB` | `46.7 KiB` | `75.9 KiB` | `100.0 KiB` | `138.0 KiB` |
| `craftsmanship/story-zardozi-macro` | `1,140.9 KiB` | `51.9 KiB` | `111.1 KiB` | `174.5 KiB` | `262.3 KiB` | `265.5 KiB` |
| `collections/bridal-lehengas-cover` | `811.4 KiB` | `27.9 KiB` | `59.9 KiB` | `98.4 KiB` | `135.3 KiB` | `164.2 KiB` |
| `collections/wedding-couture-cover` | `631.5 KiB` | `15.5 KiB` | `32.3 KiB` | `53.3 KiB` | `62.3 KiB` | `93.9 KiB` |
| `collections/reception-edits-cover` | `700.8 KiB` | `21.0 KiB` | `43.6 KiB` | `70.8 KiB` | `89.8 KiB` | `125.3 KiB` |
| `collections/sarees-occasion-cover` | `598.3 KiB` | `14.9 KiB` | `30.6 KiB` | `50.6 KiB` | `55.6 KiB` | `90.6 KiB` |
| `products/crimson-bridal-ensemble-01` | `640.3 KiB` | `15.7 KiB` | `33.1 KiB` | `54.5 KiB` | `76.8 KiB` | `99.7 KiB` |
| `products/ivory-embroidered-lehenga-01` | `610.1 KiB` | `13.9 KiB` | `30.5 KiB` | `51.9 KiB` | `61.8 KiB` | `91.2 KiB` |
| `products/rose-gold-occasion-edit-01` | `519.6 KiB` | `10.3 KiB` | `21.8 KiB` | `36.6 KiB` | `48.1 KiB` | `63.7 KiB` |

---

## 3. Delivery & Loading Optimizations Applied

- **Above-the-fold LCP Hero:** Removed `<Reveal delay={0.12}>` opacity gate on `.hero__visual` (`PLS-013`), set `loading="eager"`, `fetchPriority="high"`, and `decoding="sync"`.
- **Above-the-fold Detail/Collection/Story Heroes:** Set `loading="eager"` and `fetchPriority="high"` on `ProductPage` main image, `CollectionsPage` collection hero, and `StoryPage` hero (`PLS-022`).
- **Below-the-fold Cards & Editorials:** Kept `loading="lazy"` and `decoding="async"` with accurate intrinsic `width`/`height` for zero layout shift.
- **Responsive `sizes` Hints:** Tailored per slot (e.g., `(max-width: 420px) 92vw, (max-width: 1120px) 46vw, 22vw` for cards; `(max-width: 700px) 88vw, 520px` for hero).
- **Graceful Fallback:** `ImageAsset.jsx` renders an accessible styled fallback container (`image-asset--fallback`) if any image ever fails to load.
- **JS/CSS Build Impact:** JS bundle grew slightly (`478.32 kB` → `489.84 kB`, `+11.5 kB` raw / `+1.9 kB` gzip) for `generatedImages.js` responsive `srcSet` metadata; CSS stayed virtually identical (`84.04 kB` → `84.75 kB`, `+0.14 kB` gzip).
