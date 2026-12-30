# 09 — Phase 02 Readiness Report

**Phase:** 01 of 20 → Ready to plan Phase 02  
**Readiness Status:** **READY WITH DOCUMENTED PREREQUISITES**  
**Do NOT interpret this as production readiness.** The application remains an independent no-index preview concept with illustrative data and client-side enquiry preparation only.

---

## 1. Phase 01 Exit Criteria Check

| Criterion | Status |
| --- | :---: |
| Complete repository scan & architecture documented | DONE |
| All 15 existing routes + 3 invalid/fallback routes verified | DONE |
| Previously identified live-audit issues reproduced & classified | DONE |
| Safe Phase 01 functional bug fixes implemented (`PLS-002`, `PLS-003`, `PLS-011`, `PLS-012`) | DONE |
| Regression testing baseline expanded (unit + E2E) | DONE |
| 12 responsive viewport widths audited (`320`–`1920px`) | DONE |
| Technical health, dependency audit, header check & secret scan completed | DONE |
| Brand color palette, disclosures, routes, assets & existing features preserved | DONE |
| All 9 required audit documents generated under `audit/` | DONE |
| Production build verified locally | DONE |
| No public deployment performed | DONE |

---

## 2. Recommended Phase 02 Scope (Foundations & Hardening)

Before beginning the visual luxury redesign phases, address these high-leverage, low-design-risk foundation items in **Phase 02**:

1. **Version control safety net:** Initialize Git (or confirm upstream repository) before making structural or visual refactors.
2. **Dependency patching (`PLS-001`, `PLS-004`, `PLS-029`):**
   - Patch `vite` `6.4.5` → `>=6.4.6` and default `dev`/`preview` host from `0.0.0.0` to `127.0.0.1` (keep `--host` opt-in for LAN testing).
   - Patch `react-router-dom` `7.18.4` → `>=7.18.5`.
   - Resolve moderate transitive `semver` advisory safely.
3. **Scroll restoration (`PLS-009`):** Add route-change scroll-to-top component (preserving hash anchor jumps and back/forward history).
4. **Linting & hygiene (`PLS-031`, `PLS-032`, `PLS-035`):**
   - Add ESLint config (React + hooks + a11y rules).
   - Prune dead lookbook CSS (`.lookbook-preview*`, `.lookbook-tile*`, duplicate `.lookbook-gallery`).
   - Decide styling architecture: keep clean hand-authored CSS tokens vs properly adopting Tailwind v4 (wrapping resets in `@layer base`).
   - Move Playwright representative screenshots from `/tmp/` into `test-results/`.
   - Add a React `ErrorBoundary` around route views.
5. **Confirm Phase 03–05 redesign priorities:** Accessible type/contrast/tap-target overhaul (`PLS-005`, `PLS-006`, `PLS-007`), hero LCP reveal & offset frame fix (`PLS-013`, `PLS-027`), mobile drawer alignment + scroll lock (`PLS-014`), active nav highlighting for sub-collections (`PLS-025`), and image focal-point/placeholder label corrections (`PLS-015`, `PLS-016`).

---

## 3. Decisions Requiring Client Confirmation

The following items **cannot** be invented and must be confirmed by Prem Lehanga Studio before the corresponding future phases:

1. **Official brand logo:** Transparent/vector master logo file (`prem-logo.svg` currently uses a `#061629` navy background that differs from the burgundy/gold/ivory tokens).
2. **Provenance & photography:** Confirm that `prem-studio-pair.jpg` and the 5 supplied MP4 clips belong to the official `@premlehangastudio` account, and supply distinct high-resolution photos for the hero, 4 collections, and multi-angle product galleries.
3. **Catalog taxonomy & product specs:** Confirm final collection names, product titles, pricing policy (`Price on Enquiry` vs indicative/exact pricing), fabric/embroidery details, blouse/dupatta inclusions, customization options, sizing, and production lead times.
4. **Verified contact & location details:** Official address, city, opening hours, phone number, WhatsApp number, email, and whether the third-party directory listing (Omaxe Chowk, Chandni Chowk — excluded per `ASSET-SOURCES.md`) belongs to this studio.
5. **Brand story & testimonials:** Confirmed atelier history, founder/artisan narrative, and real customer reviews (never fabricated).
6. **Appointment workflow:** Desired backend handling (email/WhatsApp notification, database/admin dashboard, calendar slots, time zone, confirmation flow, cancellation policy, privacy policy / terms).
7. **Production domain & launch SEO approval:** Official domain URL for canonical/OG/sitemap/JSON-LD, and explicit authorization to remove `noindex, nofollow` and `Disallow: /`.
8. **Brand color confirmation:** Confirm whether burgundy/wine/antique gold/ivory/plum remain the official palette or should be tuned alongside WCAG AA contrast adjustments.
