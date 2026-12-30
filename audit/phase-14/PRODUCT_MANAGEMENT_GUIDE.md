# Product & Collection Management Guide — Prem Lehanga Studio (Phase 14)

## 1. Access Requirements

- View products/collections: `owner`, `studio_manager`, `catalogue_manager`, `viewer`.
- Create, edit, publish, draft, archive, or export catalogue CSV: `owner`, `catalogue_manager`.

## 2. Product Lifecycle

Each product record in SQLite (`products` table) supports three publication states:

- **`draft`**: Hidden from `GET /api/public/catalog`, storefront pages, and `POST /api/appointments` validation.
- **`published`**: Immediately exposed publicly (provided its parent collection is also published) and accepted as a selectable design on `/contact` viewing requests.
- **`archived`**: Removed from public storefront while preserving historical references in past appointment records.

## 3. Creating & Editing Products (`/admin/products`)

1. Click **Add product** to open the creation dialog.
2. Provide **Title** and lowercase hyphenated **URL Slug** (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
   - Slugs are locked after creation so existing links, wishlist items, and booking records are not broken.
3. Choose an existing **Collection**. Denormalized `category` labels update automatically if a collection is later renamed.
4. Set **Pricing Mode**:
   - **Price on Enquiry** (default) — displays `Price on Enquiry` across cards, Quick View, and product detail pages.
   - **Fixed Price (INR)** — requires a positive integer INR amount; formatted via `Intl.NumberFormat('en-IN')`.
5. Attach an image URL (`/assets/...` or `/api/media/...` selected directly from the **Media Library** picker) plus descriptive **Image Alt Text**.
6. Optional **SEO Title** and **SEO Description** fields persist in SQLite.
7. Click **Save product**. The UI calls `refreshCatalog()` so storefront changes apply immediately without a source-code edit or rebuild.

## 4. Managing Collections (`/admin/collections`)

- Create new collections, edit taglines/cover URLs, adjust **Display Order**, or toggle **Published on storefront**.
- Unpublishing a collection hides all child products from `GET /api/public/catalog` and prevents new public bookings from selecting that collection or its products.
- Renaming a collection automatically runs `UPDATE products SET category = ? WHERE collection_slug = ?` so category names stay consistent.

## 5. CSV Export

- Click **Export CSV** on `/admin/products` to download `prem-products.csv`.
- All cells pass through `sanitizeCsvCell()` to neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
