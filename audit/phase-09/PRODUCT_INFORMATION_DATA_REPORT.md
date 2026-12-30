# Phase 09 — Product Information & Data Report

## 1. Verified / Present Attributes Per Product (`5` Items)
| Product | Category | Image Source | `og:image` Set | Natural → Rendered (`1440px`) |
| --- | --- | --- | --- | --- |
| Crimson Bridal Ensemble | Bridal Lehengas | `crimson-bridal-ensemble-01-864w.avif` (Phase 03 concept) | Yes | `691×921 → 624×832` |
| Ivory Embroidered Lehenga | Wedding Couture | `ivory-embroidered-lehenga-01-864w.avif` (Phase 03 concept) | Yes | `691×921 → 624×832` |
| Rose Gold Occasion Edit | Reception Edits | `rose-gold-occasion-edit-01-864w.avif` (Phase 03 concept) | Yes | `691×921 → 624×832` |
| Midnight Wedding Ensemble | Sarees & Occasion Wear | `prem-reel-02-poster.jpg` (supplied video still) | Yes | `640×1138 → 624×832` |
| Blush Reception Ensemble | Reception Edits | `prem-reel-05-poster.jpg` (supplied video still) | Yes | `640×1138 → 624×832` |

## 2. Information Displayed in `ProductDetailsAccordion`
- **Overview & details:** Displays strictly verified fields via `getVerifiedSpecRows()` (currently `Collection` and `Reference ID`; `Fabric`, `Colours`, `Surface Detail`, `Silhouette`, `Blouse`, `Dupatta`, `Occasion`, `Sizes`, `Availability`, `Customisation`, `Care`, and `Delivery` render automatically once supplied).
- **Sizing & customisation:** Honest note + accessible **`Size guidance` dialog** explicitly stating no placeholder measurements are published, with a direct CTA linking to `/contact?product=<slug>`.
- **Availability & care:** Directs visitors to confirm availability, lead times, and care guidance with Prem Lehanga Studio.

## 3. Missing Data Requiring Client Confirmation
1. Verified multi-angle garment photography (`front`, `side`, `back`, `embroidery`, `dupatta`) per SKU.
2. Actual product names, descriptions, fabric compositions, embroidery types, garment inclusions, numeric prices (if public), and size charts.
3. Confirmed customization, alteration, delivery, and care policies.
4. Whether to include WhatsApp contact once a verified business number is confirmed.
