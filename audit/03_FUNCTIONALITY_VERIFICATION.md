# 03 — Functionality Verification & Section 4 Audit Classification

**Phase:** 01 of 20  
**Scope:** Reproduce all independent live-audit observations against the actual source code and verify all core existing user journeys without modifying real/live customer data.

---

## 1. Classification of Previously Identified Live-Audit Observations (Section 4)

### A. Appointment / Viewing Form (`src/components/EnquiryForm.jsx`)
| Observation | Verified Source Reality | Classification | Phase 01 Action |
| --- | --- | --- | --- |
| Alphabetical phone input `"not-a-phone"` accepted | **Confirmed.** `pattern="[0-9+() .-]{7,24}"` fails to compile under HTML5 Unicode Sets (`v`) flag (`SyntaxError`), so Chromium silently disables validation. `"not-a-phone"`, `"-------"`, and `"+91 1234"` all passed (`phoneValid: true`, `prepared: true`). | **Confirmed bug (`PLS-002`)** | **FIXED** via `src/utils/validation.js` (`PHONE_PATTERN` valid under `v` flag + `isValidPhoneNumber`) and accessible inline feedback |
| Whitespace-only names accepted | **Confirmed.** `"   "` passed `minLength="2" required` (`nameValid: true`, `prepared: true`) and emitted `Name:    `. | **Confirmed bug (`PLS-003`)** | **FIXED** via trim/normalization + JS validation |
| Whitespace-only occasion values accepted | **Confirmed.** `"   "` passed `required` (`occasionValid: true`, `prepared: true`) and emitted `Occasion:    `. | **Confirmed bug (`PLS-003`)** | **FIXED** via trim/normalization + JS validation |
| Generates an enquiry note instead of real booking | **Confirmed.** `EnquiryForm` explicitly states *"No request has been sent or booked"* and creates browser-only copyable text to share on Instagram. | **Intentional preview behavior / Missing production functionality (`PLS-008`)** | Preserved disclosure; real booking backend deferred to dedicated booking phase |
| Appointment management unavailable | **Confirmed.** No backend API, database, admin portal, or email/WhatsApp dispatch exists. | **Missing production functionality (`PLS-008`)** | Deferred to future backend/booking phase |

### B. Homepage (`src/pages/HomePage.jsx`)
| Observation | Verified Source Reality | Classification | Phase 01 Action |
| --- | --- | --- | --- |
| `"04 Illustrative Looks"` while 5 products shown | **Confirmed.** Line 85 hardcoded `04 ILLUSTRATIVE LOOKS`, while `products.length` is `5`. | **Confirmed bug (`PLS-011`)** | **FIXED** — dynamically derived from `products.length` (`05 ILLUSTRATIVE LOOKS`) |
| 5 featured products create unbalanced 4+1 grid | **Confirmed.** `.product-grid` uses `repeat(4, minmax(0, 1fr))` on desktop, putting product 05 alone on row 2. | **Design improvement (`PLS-018`)** | Deferred to redesign phase |
| Hero shows `01/04` counter without slide controls | **Confirmed.** Line 33 renders `PREM LEHANGA STUDIO · 01 / 04` with `0` slide buttons or carousel logic. | **Design improvement (`PLS-019`)** | Deferred to hero redesign phase |
| Repeated use of identical photographs | **Confirmed.** 13 `<img>` slots + 3 `<video poster>` slots (16 visual slots) share only 6 unique still images (`prem-reel-04-poster.jpg` appears 4×). | **Design improvement / Media dependency (`PLS-017`)** | Deferred; awaits official studio photography |
| Excessive vertical whitespace | **Confirmed.** Homepage height is `10,174px` at `1440px` wide; sections use `clamp(78px, 10vw, 150px)` (`144px` top + `144px` bottom at `1440px`). | **Design improvement (`PLS-020`)** | Deferred to redesign phase |

### C. Product Detail (`src/pages/ProductPage.jsx` & `src/components/Lightbox.jsx`)
| Observation | Verified Source Reality | Classification | Phase 01 Action |
| --- | --- | --- | --- |
| Only 1 image per published design | **Confirmed.** Every record in `src/data/products.js` has a single `image` field (`01 / 01`). | **Intentional preview behavior / Missing studio assets (`PLS-024`)** | Awaits multi-angle studio photos |
| Prev/next gallery controls shown for single image | **Confirmed.** `Lightbox.jsx` unconditionally rendered `.lightbox__arrow--left` and `.lightbox__arrow--right` even when `items.length === 1`. | **Confirmed bug (`PLS-012`)** | **FIXED** — controls hidden and arrow keys guarded when `items.length <= 1` |
| Blank loading areas before images render | **Confirmed.** `ImageAsset.jsx` sets `loading="lazy"` globally (including above-the-fold product/collection hero images), and hero `<Reveal delay={0.12}>` starts at `opacity: 0` (`PLS-013`, `PLS-022`). On `/` at `y=0`, 6 off-screen images reported `complete: false` initially. | **Confirmed bug / Performance improvement (`PLS-013`, `PLS-022`)** | Documented for performance & media phase |
| Product info is illustrative & incomplete | **Confirmed.** No fabric, embroidery, blouse/dupatta, sizing, or lead-time specs exist (`demo: true`). | **Intentional preview behavior / Missing production content (`PLS-024`)** | Do not fabricate specs; awaits client confirmation |

### D. Accessibility (`src/styles.css`)
| Observation | Verified Source Reality | Classification | Phase 01 Action |
| --- | --- | --- | --- |
| Desktop nav text ≈ `10px` | **Confirmed.** `.nav-link` computes to `10px` at `1440px` (`9px` at `≤1120px`). | **Confirmed bug (`PLS-005`)** | Deferred to Phase 02+ typography/accessibility overhaul |
| Desktop form inputs ≈ `11px` | **Confirmed.** `.form-grid input, select, textarea` compute to `11px` at `1440px`. | **Confirmed bug (`PLS-005`)** | Deferred (note: new `.field-error` & `.form-error-summary` added in Phase 01 use `12px`) |
| Mobile product labels `5–7px` | **Confirmed.** `.product-card__meta .eyebrow` = `5px`, `.product-card__bottom` = `7px`, `.collection-card__bottom .eyebrow` = `5px`, `.wordmark__text > small` = `5px` (`4.5px` at `≤380px`). | **Confirmed bug (`PLS-005`)** | Deferred to accessibility/design phase |
| Mobile form input font size ≈ `10px` | **Confirmed.** `10px` at `390px` (also triggers iOS Safari auto-zoom because `< 16px`). | **Confirmed bug (`PLS-005`)** | Deferred to accessibility/design phase |
| Mobile wishlist touch target ≈ `33px` | **Confirmed.** `.product-card__heart` measures `33×33px` at `390px` (header icons `33×38px`, mobile menu button `34×38px`, collection arrow `27×27px`). | **Confirmed bug (`PLS-006`)** | Deferred to accessibility/design phase |

### E. SEO (`index.html`, `src/components/PageMeta.jsx`, `public/`)
| Observation | Verified Source Reality | Classification | Phase 01 Action |
| --- | --- | --- | --- |
| `noindex, nofollow` on public pages | **Confirmed.** Set in `index.html`, `PageMeta.jsx`, `public/robots.txt`, and empty `public/sitemap.xml`. | **Intentional preview behavior (`PLS-030`)** | Preserved until approved public launch |
| No canonical URL | **Confirmed.** `canonical: null` on all 18 routes. | **Missing production functionality (`PLS-026`)** | Deferred until production domain is confirmed |
| No structured data (JSON-LD) | **Confirmed.** `ldJsonCount: 0` on all 18 routes. | **Missing production functionality (`PLS-026`)** | Deferred until verified studio business data is confirmed |
| No responsive image `srcset` | **Confirmed.** `imgsWithSrcset: 0` on all 18 routes. | **Missing production functionality / Performance (`PLS-022`)** | Deferred to image optimization phase |

---

## 2. Core Functionality Regression Verification

| Area | Test Case | Status | Evidence / Notes |
| --- | --- | :---: | --- |
| **Search** | Relevant result (`Rose Gold`) | PASS | Navigates to `/collections?search=Rose%20Gold`, renders 1 card |
| Search | No-result state (`nothing matches`) | PASS | Shows `"No matching edit"` empty state |
| Search | Empty / whitespace header search | PASS | Shows `role="alert"` error `"Enter a word or collection to search."` |
| Search | Case-insensitive search (`ivory`) | PASS | Matches `Ivory Embroidered Lehenga` |
| Search | Search reset (`Reset the edit`) | PASS | Clears query & restores all 5 products |
| Search | Category-specific search (`ivory` + `Bridal Lehengas`) | PASS | Returns 0 matches & displays empty state cleanly |
| **Collections** | All 4 collection categories + `All edits` | PASS | All render accurately |
| Collections | Exact counts | PASS | All: 5, Bridal: 1, Wedding Couture: 1, Reception: 2, Sarees & Occasion: 1 |
| Collections | A–Z title sorting | PASS | Verified exact `localeCompare` sort order |
| Collections | Empty collections / invalid collection slug | PASS | Clean fallback (`This edit is not here.`) |
| Collections | Filter reset | PASS | Restores all 5 items and default sort |
| **Wishlist** | Add & remove item | PASS | Works from homepage, collections, product detail, wishlist |
| Wishlist | Duplicate prevention | PASS | `Set` deduplication on read + toggle check |
| Wishlist | Header counter synchronization | PASS | Updates `0` → `1` → `0` immediately |
| Wishlist | Persistence after reload | PASS | Retained via `localStorage` (`prem-lehanga-studio-wishlist`) |
| Wishlist | Empty state | PASS | Shows `"waiting to begin."` CTA |
| Wishlist | Sync across `/`, `/collections`, `/product/:slug` | PASS | Saving on `/` sets `aria-pressed="true"` on `/product` and `/collections` |
| **Product Detail** | Navigation & breadcrumbs | PASS | Home / Collections / Category / Product links work |
| Product Detail | Gallery open & close | PASS | Click enlarges lightbox; Escape / close button dismisses |
| Product Detail | Single-image navigation controls | PASS (Fixed) | Prev/next hidden & arrow keys ignored after Phase 01 fix |
| Product Detail | Related products | PASS | Displays 2 related cards excluding current item |
| Product Detail | Enquiry message generation & clipboard | PASS / Gap | Copy invokes `navigator.clipboard.writeText`; silent failure gap on `ProductPage` noted (`PLS-028`) |
| **Appointment Form** | Required fields, whitespace-only, invalid phone, symbols-only, too-short digits, past date | PASS (Fixed) | Rejected with accessible `role="alert"` + `aria-invalid` + error summary; no note generated |
| Appointment Form | Valid phone formats (`+91`, `+1`, `+44`, `0044`, dots, spaces, hyphens) | PASS (Fixed) | Accepted and verified via unit + E2E tests |
| Appointment Form | Trim/normalize + modify after generation | PASS (Fixed) | Trims & collapses internal spaces; modifying any field clears prepared note |
| Appointment Form | Optional collection/note + clipboard | PASS (Fixed) | Works; copy failure now displays accessible fallback error |
| **Lookbook** | Still previews & multi-image lightbox | PASS | 5 frames open, next/prev buttons & ArrowLeft/ArrowRight/Escape work |
| Lookbook | Video `preload="none"`, no autoplay, 1 active at a time | PASS | 0 `.mp4` requests until play; playing clip 2 pauses clip 1 |
| Lookbook | Media loading error fallback | **Gap (`PLS-028`)** | No `onError` fallback UI if a video or poster fails to load |
