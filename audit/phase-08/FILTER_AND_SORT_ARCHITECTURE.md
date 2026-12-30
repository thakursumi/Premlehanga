# Phase 08 — Filter, Sort & Scalability Architecture

## 1. Coherent Interaction Model
- **Desktop (`>900px`):** Expandable inline **`DesktopFilterPanel`** toggled by `Filters` button inside the collections toolbar. Instant multi-select updates sync immediately to URL parameters (`?collection=bridal-lehengas,reception-edits`).
- **Mobile (`<=900px`):** Dedicated full-height **`MobileFilterDrawer`** (`role="dialog"`, `aria-modal="true"`, body-scroll lock, Tab focus trap, Escape dismiss). Uses **staged pending selections** with explicit `Clear all` and `Show N designs` apply button to avoid accidental jitter behind the drawer.
- **One coherent mode per viewport** — desktop never renders the mobile drawer; mobile never renders the inline panel.

## 2. Dynamic Data-Driven Facets (`deriveFilterFacets`)
| Facet | Public 5-Item Dataset | Isolated 24-Item Test Fixture |
| --- | --- | --- |
| `Collection` (multi-select checkboxes) | **Exposed** (`4` options with live counts) | Exposed (`4` options) |
| `Occasion` | Hidden (`0` verified values) | Auto-exposed (`2` options) |
| `Colour` (`ColorSwatchFilter` foundation) | Hidden (`0` verified values) | Auto-exposed (`2` swatches + labels + check indicator) |
| `Fabric` | Hidden (`0` verified values) | Auto-exposed (`2` options) |
| `Embroidery` | Hidden (`0` verified values) | Supported |
| `Size` | Hidden (`0` verified values) | Supported |
| `Price range` | Hidden (`null`) | Auto-derived `{ min, max }` |

## 3. Sorting Rules (`getAvailableSortOptions`)
- **Active on current dataset:** `Featured` (`featured`), `Title A–Z` (`title`, backward-compatible URL/test key), `Title Z–A` (`title-desc`).
- **Automatically unlocked when verified data arrives:** `Newest` (`newest` when valid `publication.createdAt` exists), `Price: Low to High` (`price-asc`), `Price: High to Low` (`price-desc`).
- **Price on Enquiry guarantee:** `getNumericPrice` returns `null` (never `0`); both ascending and descending numeric sorts place enquiry-only items strictly **after** numeric-priced items.

## 4. URL State & Safe Parsing
- Supported query parameters: `?search=`, `?collection=` (comma-separated multi-select), `?sort=`, `?page=`.
- `parseListParam` deduplicates and drops invalid slugs.
- `sanitizeSortParam` falls back safely to `'featured'` for unrecognized sort values.
- Verified across hard refresh (`page.reload()`), individual chip removal, and browser back/forward navigation.

## 5. Scalability Verification
- `paginateItems(items, page, 12)` hides pagination automatically on the current 5-item catalogue (`hasPagination: false`) and splits larger datasets cleanly (`fixture24` → 2 pages of 12).
- `tests/catalogue.test.mjs` validates scalability with an isolated 24-item fixture **without adding fake products to the public site**.
