# 02 — Complete Route Verification — Prem Lehanga Studio (Phase 19)

## Public Storefront (20 Routes Verified)

| Route | Component | Auth | Refresh / E2E |
| --- | --- | --- | :---: |
| `/` | `HomePage` | Public | Verified |
| `/collections` | `CollectionsPage` | Public | Verified |
| `/collections/bridal-lehengas` | `CollectionsPage` | Public | Verified |
| `/collections/wedding-couture` | `CollectionsPage` | Public | Verified |
| `/collections/reception-edits` | `CollectionsPage` | Public | Verified |
| `/collections/sarees-occasion-wear` | `CollectionsPage` | Public | Verified |
| `/product/crimson-bridal-ensemble` | `ProductPage` | Public | Verified |
| `/product/ivory-embroidered-lehenga` | `ProductPage` | Public | Verified |
| `/product/rose-gold-occasion-edit` | `ProductPage` | Public | Verified |
| `/product/midnight-wedding-ensemble` | `ProductPage` | Public | Verified |
| `/product/blush-reception-ensemble` | `ProductPage` | Public | Verified |
| `/lookbook` | `LookbookPage` | Public | Verified |
| `/our-story` | `StoryPage` | Public | Verified |
| `/contact` | `ContactPage` | Public | Verified |
| `/wishlist` | `WishlistPage` | Public | Verified |
| `/faq` | `FaqPage` | Public | Verified |
| `/privacy-policy` | `PolicyPage` | Public | Verified (draft notice) |
| `/terms-and-conditions` | `PolicyPage` | Public | Verified (draft notice) |
| `/appointment-policy` | `PolicyPage` | Public | Verified (draft notice) |
| `/not-a-real-route` (+ invalid collection/product slugs) | `NotFoundPage` / recovery | Public | Verified |

## Admin Console (16 Routes Verified)

`/admin/login` (public gate), plus 15 protected routes: `/admin/dashboard`, `/admin/appointments`, `/admin/appointments/calendar`, `/admin/enquiries`, `/admin/customers`, `/admin/products`, `/admin/collections`, `/admin/media`, `/admin/content`, `/admin/availability`, `/admin/analytics`, `/admin/notifications`, `/admin/settings`, `/admin/users`, `/admin/audit-logs`. All protected routes redirect unauthenticated users to `/admin/login`.
