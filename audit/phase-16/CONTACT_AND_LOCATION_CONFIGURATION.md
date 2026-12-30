# Contact & Location Configuration — Prem Lehanga Studio (Phase 16)

## 1. Current Active Configuration

- **Instagram (`verified`):** `@premlehangastudio` → `https://www.instagram.com/premlehangastudio/`
- **Private Viewing Form (`active`):** Real SQLite-backed Phase 13 booking request (`EnquiryForm.jsx`) + `BookingLookup.jsx`
- **Telephone / Email / WhatsApp / Address / Hours / Maps URL:** Intentionally blank in `business_settings` until verified by the studio owner.

## 2. How to Enable Verified Details (No Code Edits Required)

1. Sign in as `owner` at `/admin/settings`:
   - Fill **Verified Studio Address**
   - Fill **Verified Maps / Directions URL** (must start with `https://` — e.g., an official Google Maps place URL; **no guessed pin or paid Maps Embed API key required**)
   - Fill **Verified Business Hours**
   - Fill **Verified Phone** (auto-renders safe `tel:` link)
   - Fill **Verified Email** (auto-renders safe `mailto:` link)
   - Optional: customize **Footer Tagline** and **Studio Visit Copy**
2. To enable verified **WhatsApp click-to-chat**, open `/admin/notifications` → **Reminder & Channel Rules**, supply the verified WhatsApp Business number (7–15 digits), and toggle **Show WhatsApp enquiry button on storefront**.
3. Saved values sync immediately via `GET /api/public/catalog` (`CatalogContext`) across `/contact`, `ContactChannels`, global Footer, `/product/:slug`, and Wishlist multi-enquiry dialogs.

## 3. Why No Embedded Map Yet

Per Phase 16 guidelines, no map embed or guessed pin is displayed while the physical studio address awaits owner verification. Once verified, linking directly to the official Google Maps URL requires zero paid API billing or API key exposure.
