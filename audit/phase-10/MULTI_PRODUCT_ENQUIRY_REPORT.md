# Phase 10 — Multi-Product Enquiry Report

## Workflow
1. Visitor reviews shortlisted designs on `/wishlist`.
2. Optional checkboxes (`Select for enquiry`, `Select all shown`) select a subset; if none are checked, actions default transparently to the full saved shortlist.
3. **`Prepare enquiry / share (N)`** opens `MultiEnquiryDialog.jsx` containing:
   - Count of selected designs (`N saved designs`).
   - Numbered list of public product titles, categories, and clean canonical links.
   - `Copy enquiry note`, `Copy links only`, `Share`, `Continue to private viewing ↗`, and `Open Instagram ↗`.
   - Honest disclosure: no message is sent automatically.
4. **`Private viewing (N)`** routes to `/contact?products=slug1,slug2,...`.
5. `ContactPage.jsx` validates every incoming slug against `getProduct()`, safely drops unknown/deleted slugs with a subtle status note, renders removable chips, and updates the prefilled note/collection while **preserving user-entered name, phone, date, and occasion** (`EnquiryForm.jsx` `prevPrefillRef` guard).

Verified end-to-end in Playwright E2E test #22 (`Meera Kapoor` preserved when removing `Crimson Bridal Ensemble` chip).
