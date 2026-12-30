# Phase 09 — Product Enquiry Flow Report

## 1. Contextual Enquiry Pathways
1. **Product-Specific Private Viewing (`/contact?product=<slug>`):**
   - Validates `slug` via `getProduct(slug)` (invalid slugs safely ignored with zero crash or empty banner).
   - Displays a subtle reference chip linking back to the selected design (`Preparing note for Crimson Bridal Ensemble ↗`).
   - Prefills `Collection of interest` (`Bridal Lehengas`) and `A note for the studio` (`I would like to enquire about Crimson Bridal Ensemble (Bridal Lehengas, Ref: crimson-bridal-ensemble).`).
   - Preserves full user editability and honest non-booking disclosure (`EnquiryForm` validates via Phase 01 rules; no live booking submitted).
2. **Prepared Enquiry Note (`Copy enquiry note`):**
   - Includes brand name, product title, collection, reference ID, and clean current product URL via `buildProductEnquiryMessage()`.
   - Shows inline confirmation (`Copied`) or accessible `role="alert"` fallback on clipboard failure.
3. **Direct Instagram Profile (`Enquire on Instagram`):**
   - Uses verified `brand.instagramUrl` (`target="_blank" rel="noreferrer"`).
4. **Share / Copy Link (`Share design`):**
   - Uses native Web Share API (`navigator.share`) when supported, gracefully falling back to clipboard URL copy with `Link copied` feedback or `role="alert"` error message. Zero customer data included in shared URLs.
5. **Mobile Sticky Bar (`<=760px`):**
   - Opaque `#FFFCF7` bottom bar with safe-area padding (`env(safe-area-inset-bottom)`) offering 1-tap `Private viewing ↗` and `Instagram` actions. Bottom page padding clears footer content cleanly.
