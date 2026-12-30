# Phase 07 — Collection Page Component Guide

## Component Architecture (`src/components/collections/`)

### 1. `CollectionHero.jsx`
- **Props:** `{ current, totalCount, isFiltered }`
- **Responsibilities:**
  - Renders accessible `<nav className="col-breadcrumb" aria-label="Breadcrumb">`.
  - Renders eyebrow, `EDIT 01–04` / `COMPLETE PREVIEW` kicker, safe `SplitTitle` `<h1>` (handles single-word titles safely without empty leading lines), concise description, live count badge (`05 illustrative designs`), `Browse designs` (`#catalogue`), and `Private viewing` (`/contact`).
  - Visual slot automatically switches between:
    - **2×2 photographic campaign mosaic** on `/collections` (`!current`) linking to all 4 category routes.
    - **Single framed portrait** (`3:4`, `object-position: center top`, champagne hairline offset frame) on `/collections/:slug`.
  - Category mood modifier class (`.col-hero--all`, `.col-hero--bridal-lehengas`, `.col-hero--wedding-couture`, `.col-hero--reception-edits`, `.col-hero--sarees-occasion-wear`) tunes background hue subtly within the Royal Burgundy × Champagne family.

### 2. `CollectionNav.jsx`
- **Props:** `{ collections, activeCategory, countsBySlug, totalProducts, onSelect }`
- **Responsibilities:**
  - Renders a single unified horizontal strip (`role="group" aria-label="Filter by collection"`).
  - Visual count numerals use `aria-hidden="true"` so screen readers and Playwright match clean accessible names (`All edits`, `Bridal Lehengas`, `Wedding Couture`, `Reception Edits`, `Sarees & Occasion Wear`).
  - Mobile scroll-snap overflow (`overflow-x: auto; scrollbar-width: none`) keeps all 5 tabs reachable with zero page overflow.

### 3. `CollectionStates.jsx`
- **`CollectionNotFoundState`**: Branded `04` invalid-slug view with `Explore all collections` (`/collections`) and `Contact the studio` (`/contact`).
- **`CollectionEmptyState`**: Accessible `role="status"` no-results state displaying the active search term, `Reset the edit`, and `Contact the studio`.
- **`CollectionLoadingState`**: Shimmer skeleton layout ready for future async API phases (respects `prefers-reduced-motion`).
- **`CollectionErrorBoundary`**: React error boundary wrapping `CollectionsContent` with recoverable `Try again` and `Return home` actions.

### 4. Adaptive Catalogue Grid (`CollectionsPage.jsx` + `collections.css`)
| Result Count | Class | Desktop Layout | Companion Tile |
| --- | --- | --- | --- |
| `0` | `CollectionEmptyState` | Centered status card | Reset + Contact |
| `1` | `.catalogue-single` | `390px` card + companion panel | Category- or search-specific guidance |
| `2` | `.catalogue-grid--pair` | `3`-col row (2 cards + companion tile) | Category-specific guidance |
| `3` | `.catalogue-grid--trio` | `3`-col row | None |
| `5` | `.catalogue-grid--trio` | `3×2` symmetrical grid (5 cards + companion tile) | Archive preview guidance |
| `4` or `6+` | `.catalogue-grid--quad` | Scalable `4`-col gallery (`3`-col `<=1120px`, `2`-col `<=760px`, `1`-col `<=420px`) | None |

### 5. `collectionThemes.js`
Centralizes non-fabricated category copy, hero mood keys, mosaic tiles, and companion notes. Keeps `src/data/collections.js` and `src/data/products.js` untouched so Phases 01–06 remain compatible.
