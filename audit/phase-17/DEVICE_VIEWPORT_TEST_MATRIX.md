# Device & Viewport Test Matrix — Prem Lehanga Studio (Phase 17)

**Important Honesty Note:** All results below come from **Playwright Desktop Chromium responsive viewport emulation**, **not** physical mobile phones or tablets.

## 1. Full 20-Width Matrix Tested (13 Representative Routes)

Widths: `320, 360, 375, 390, 393, 414, 430, 480, 600, 768, 820, 834, 1024, 1280, 1366, 1440, 1536, 1920, 2560, 3440` (`px`).

- **Public Full-Sweep Routes (8 × 20 = 160 checks):** `/`, `/collections`, `/product/crimson-bridal-ensemble`, `/lookbook`, `/contact`, `/wishlist`, `/faq`, `/privacy-policy` → **`0` overflows, `0` broken images**.
- **Admin Full-Sweep Routes (5 × 20 = 100 checks):** `/admin/dashboard`, `/admin/appointments`, `/admin/appointments/calendar`, `/admin/products`, `/admin/notifications` → **`0` overflows, `0` broken images**.

## 2. Core 8-Width Matrix Tested (Remaining 23 Routes)

Widths: `320, 390, 480, 768, 1024, 1440, 1920, 3440` (`px`).

- **Remaining Public Routes (12 × 8 = 96 checks):** 4 collection categories, 4 remaining product pages, `/our-story`, `/terms-and-conditions`, `/appointment-policy`, `/not-a-real-route` → **`0` overflows**.
- **Remaining Admin Routes (11 × 8 = 88 checks):** `/admin/login`, `/admin/enquiries`, `/admin/customers`, `/admin/collections`, `/admin/media`, `/admin/content`, `/admin/availability`, `/admin/analytics`, `/admin/settings`, `/admin/users`, `/admin/audit-logs` → **`0` overflows**.

**Grand Total:** `160 + 96 + 100 + 88 = 444` checks (`0` page-level horizontal overflows).
