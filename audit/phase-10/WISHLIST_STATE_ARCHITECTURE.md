# Phase 10 — Wishlist State Architecture

## Single Source of Truth (`src/context/WishlistContext.jsx`)
- **Primary state:** `items` (`string[]` of unique product slugs), synced with `itemsRef` so `toggle` and `remove` stay pure inside React StrictMode without double-firing toasts or timestamp updates.
- **Metadata state:** `meta` (`{ version: 1, savedAt: { [slug]: isoString } }`), recorded strictly for newly saved designs (never fabricated for legacy items).
- **Hydration & Error States:** `hydrated` flag avoids premature empty flash; `storageError` flags private-browsing/write failures gracefully without crashing.
- **Cross-Tab Synchronization:** Listens to `window.addEventListener('storage', ...)` for both `prem-lehanga-studio-wishlist` and `prem-lehanga-studio-wishlist-meta`. *(Browser-local cross-tab only — no cross-device sync claimed without backend.)*
- **Synchronized Consumers:** Header wishlist counter, Homepage `FeaturedCarousel`, Collections & Category cards, Search Overlay suggestions, Quick View dialog, Product Detail page & Related/Recently Viewed grids, and `/wishlist`.
- **Undo Mechanism:** Stores `{ type: 'removed', slug, label, previousIndex, canUndo: true }` and auto-dismisses after `4500ms`; clicking `Undo` re-inserts at exact previous position cleanly.
