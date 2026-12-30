# Footer Navigation Report — Prem Lehanga Studio (Phase 16)

Redesigned global footer (`src/components/SiteLayout.jsx`, `src/styles/support.css`) on deep burgundy (`#2A0714`) with jaali weave texture, ivory typography, and champagne accents.

## 1. Column Architecture (6 Balanced Columns on Desktop)

| Column | Links / Content | Empty / Unsupported Guard |
| --- | --- | --- |
| Brand | Authorized logo, editable `footerTagline`, `Independent concept preview` pill | Always accurate |
| Collections | Bridal Lehengas, Wedding Couture, Reception Edits, Sarees & Occasion Wear, All Collections | All valid active routes |
| Explore | Our Story, The Prem Edit (`/lookbook`), Saved Designs (`/wishlist`) | All valid active routes |
| Support | Contact Studio (`/contact`), FAQs (`/faq`), Private Viewing (`/contact#appointment`), Appointment Info (`/appointment-policy`) | All valid active routes |
| Policies | Privacy Policy, Terms & Conditions, Appointment Policy | Clearly flagged as drafts in bottom strip & page banners |
| Business & Social | Official Instagram (`@premlehangastudio`), gated WhatsApp, verified phone/email, verified address or visit copy, verified hours | Unverified phone/email/WhatsApp/hours **omitted** (no empty `#`, `tel:`, or `mailto:`) |

## 2. Responsive Grid Progression

- `> 1180px`: 6-column editorial grid (`minmax(220px, 1.5fr) repeat(4, minmax(120px, 1fr)) minmax(180px, 1.2fr)`).
- `<= 1180px`: 3-column grid.
- `<= 640px`: 2-column grid with Brand spanning full width.
- `<= 380px`: clean single-column stack.
