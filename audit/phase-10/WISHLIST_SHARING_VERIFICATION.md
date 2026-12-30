# Phase 10 — Wishlist Sharing Verification

## Privacy & Authenticity Controls
- **Included in shared/copied output (`buildMultiProductEnquiry` & `buildShortlistLinksText`):** public product titles, categories, count, and clean `/product/<slug>` URLs only.
- **Strictly excluded:** customer names, phone numbers, email, session IDs, auth tokens, private enquiry notes, and local storage identifiers.
- **Honest local-only wording:** Because no backend database exists yet, no fake cross-device shareable wishlist URL is invented. Visitors receive honest formatted text/link-list sharing and native Web Share API fallback when supported by the browser.
- **Clipboard failure protection:** Shows accessible `role="alert"` manual-copy fallback if `navigator.clipboard.writeText` rejects.
