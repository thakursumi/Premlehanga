# Phase 08 — Quick View Component Guide

## Architecture
- **`src/context/QuickViewContext.jsx`**: Single global state mounted inside `App.jsx`. Prevents overlapping dialogs and stores `triggerRef` for reliable focus restoration.
- **`src/components/QuickViewDialog.jsx`**: Single dialog instance mounted inside `SiteLayout.jsx`. Triggerable from Homepage `FeaturedCarousel`, Collections, Search results, and Wishlist cards.

## Features & Honest Content Guardrails
- Primary image (edge-to-edge `object-fit: cover; object-position: center top` on desktop; `max-height: 40vh` compact mobile framing fitting 100% of dialog including wishlist button inside `390×844`!).
- Additional thumbnails & prev/next controls render **strictly when `images.length > 1`** (hidden for all 5 current single-image products).
- Category eyebrow, product `<h2>` heading, `formatProductPrice(product)` (`Price on Enquiry`), description, honest concept/studio disclosure, live-synced `WishlistButton`, `View full details ↗` (`/product/:slug`), and `Private viewing ↗` (`/contact`).
- Zero fake add-to-cart or online checkout controls.

## Accessibility Checklist
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`.
- Initial focus placed on `Close quick view` button.
- Tab / Shift+Tab focus trap stays inside the dialog.
- `document.body.classList.add('has-modal')` locks background scroll.
- `Escape` key and backdrop click close dialog and **restore focus** to the opening `Quick view` trigger button.
- Navigating via `View full details` or `Private viewing` closes with `restoreFocus = false` so focus never races route transitions.
- Keyboard `ArrowLeft`/`ArrowRight` supported when `images.length > 1`.
