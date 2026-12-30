# Phase 08 — Product Data Schema Report

## 1. Current Dataset Audit (`src/data/products.js` — 5 Items)
| Field | Status | Coverage | Usage |
| --- | --- | --- | --- |
| `slug` | Present (route key) | `5 / 5` | Product route & wishlist local storage key |
| `title` | Illustrative | `5 / 5` | Display heading, search, sorting |
| `category` | Illustrative | `5 / 5` | Card eyebrow, search |
| `collection` | Illustrative | `5 / 5` | Multi-select filter facet & route mapping |
| `description` | Illustrative placeholder | `5 / 5` | Quick View, product detail, search |
| `image` / `imageAlt` | Present (`01–03` Phase 03 concept, `04–05` supplied video stills) | `5 / 5` | Primary image |
| `responsive` | Phase 03 AVIF/WebP/JPEG set | `3 / 5` | `01–03` only; `04–05` pending quota reset |
| `conceptMedia` | True on `01–03` | `3 / 5` | Drives honest disclosure wording |
| `demo` | True on all `5` | `5 / 5` | Marks illustrative dataset |
| `number` | Legacy decorative | `5 / 5` | Removed from `ProductCard` display in Phase 08 |
| `variant` | Legacy SVG fallback | `5 / 5` | Fallback only when `image` missing |

## 2. Unsupported / Missing Fields (Not Fabricated)
These fields are supported structurally by `src/data/productSchema.js` and `src/utils/catalogue.js` but remain **omitted and hidden in UI** until confirmed by Prem Lehanga Studio:
- `pricing.amount` / `price` (numeric prices — all items currently display `Price on Enquiry`)
- `attributes.colors` (verified color swatches with names & hex)
- `attributes.fabric`
- `attributes.occasion`
- `attributes.embroidery`
- `attributes.sizes`
- `attributes.availability` (`available`, `made-to-order`, `sold-out`)
- `attributes.customizable`
- `publication.createdAt` / `publication.isNew`
- `secondaryImage` / multi-image `media[]` arrays (`5 / 5` currently have `1` image)

## 3. Schema Safety Helpers (`src/data/productSchema.js`)
- `getProductImages(product)` — returns verified image array without inventing secondary views.
- `getNumericPrice(product)` — returns positive finite number or `null` (never treats enquiry-only as `0`).
- `formatProductPrice(product)` — returns formatted `INR` currency when verified, otherwise `'Price on Enquiry'`.
- `getProductId(product)` — prefers `id`, falls back cleanly to `slug` preserving existing routes and saved wishlist entries.
