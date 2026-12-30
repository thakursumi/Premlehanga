# Public Website Sync Report — Prem Lehanga Studio (Phase 14)

## 1. Sync Architecture

`src/context/CatalogContext.jsx` wraps `<App />` (`src/App.jsx`) and bridges the public storefront with live SQLite records exposed via `GET /api/public/catalog`:

1. **Instant Static Fallback**: Renders initial static data (`src/data/brand.js`, `src/data/collections.js`, `src/data/products.js`, `src/data/navigation.js`) immediately so there is zero blank flash and offline/static-only builds still work.
2. **Live Overlay**: Fetches `/api/public/catalog` (`cache: 'no-store'`). When `ok: true`, replaces collections, products, announcement bar, and brand settings with DB-backed values.
3. **Immediate SPA Refresh**: Admin mutations in `ProductsPage`, `CollectionsPage`, `ContentPage`, and `SettingsPage` call `useCatalog().refreshCatalog()` after saving so navigating back to the storefront reflects updates instantly without a hard reload.
4. **Responsive Image Preservation**: Seeded products/collections keep their Phase 03 `avifSrcSet`/`webpSrcSet`/`jpgSrcSet` sets as long as `image` still matches the static asset path. Replacing the image URL drops stale `srcSet` values cleanly so uploaded `/api/media/...` assets display correctly.

## 2. Storefront Components Wired to `useCatalog()`

- `src/components/SiteLayout.jsx` (`Header`, `Footer`)
- `src/components/header/AnnouncementBar.jsx`
- `src/components/header/CollectionsMegaMenu.jsx`
- `src/components/header/SearchOverlay.jsx`
- `src/components/header/MobileNavDrawer.jsx`
- `src/components/EnquiryForm.jsx`
- `src/components/wishlist/MultiEnquiryDialog.jsx`
- `src/pages/HomePage.jsx`
- `src/pages/CollectionsPage.jsx`
- `src/pages/ProductPage.jsx`
- `src/pages/WishlistPage.jsx`
- `src/pages/ContactPage.jsx`
- `src/pages/LookbookPage.jsx`

## 3. Booking API Sync

`server/bookingService.js` validates `collectionSlug` and `productSlugs` directly against SQLite (`collections.is_published = 1`, `products.status = 'published'`).
- Draft/archived products and unpublished collections are rejected (`400`) on new public bookings.
- Newly published products created in `/admin/products` are immediately accepted by `POST /api/appointments`.
- Historical appointments continue resolving product names cleanly even if a product is later drafted or archived (`publishedOnly: false`).

## 4. What Syncs Without Code Changes

- Adding, editing, pricing (`enquiry` ↔ `fixed`), publishing, drafting, or archiving products.
- Adding, editing, reordering, renaming (auto-syncs product `category`), publishing, or unpublishing collections.
- Editing or toggling the storefront announcement bar.
- Editing studio name, Instagram handle/URL, visit copy, and optional verified contact info.
- Updating appointment availability rules, working days, hours, capacity, blocked dates, and live-slot mode.
