# 05 — Responsiveness & Multi-Viewport Baseline Audit

**Phase:** 01 of 20  
**Tool Used:** Headless Chromium via Playwright (`vite preview` serving `dist/` on `http://127.0.0.1:4197`).  
**Note on Scope:** Real Chromium viewport resizing was executed across all 12 requested widths. Physical iOS Safari / Android Chrome / Firefox / WebKit devices were **not** tested in this session and should be tested during dedicated QA phases.

---

## 1. Test Matrix (12 Widths × 7 Key Routes = 84 Checks)

**Tested widths:** `320`, `360`, `375`, `390`, `414`, `480`, `768`, `820`, `1024`, `1280`, `1440`, `1920` px  
**Viewport heights:** `844px` for `< 600px` widths; `900px` for `>= 600px` widths (plus `320×640` mobile drawer check)  
**Routes checked per width:** `/`, `/collections`, `/product/crimson-bridal-ensemble`, `/lookbook`, `/our-story`, `/contact`, `/wishlist`

| Width (px) | Horizontal Overflow (all 7 routes) | Nav Wrap / Clip / Header Overlap | Image Overflow | Side Note Clip | `.product-grid` Columns on `/` |
| ---: | :---: | :---: | :---: | :---: | ---: |
| 320 | 0 | 0 | 0 | 0 | 2 |
| 360 | 0 | 0 | 0 | 0 | 2 |
| 375 | 0 | 0 | 0 | 0 | 2 |
| 390 | 0 | 0 | 0 | 0 | 2 |
| 414 | 0 | 0 | 0 | 0 | 2 |
| 480 | 0 | 0 | 0 | 0 | 2 |
| 768 | 0 | 0 | 0 | 0 | 2 |
| 820 | 0 | 0 | 0 | 0 | 2 |
| 1024 | 0 | 0 | 0 | 0 | 2 |
| 1280 | 0 | 0 | 0 | 0 | 4 |
| 1440 | 0 | 0 | 0 | 0 | 4 |
| 1920 | 0 | 0 | 0 | 0 | 4 |

**Total automated layout-overflow flags triggered across 84 checks:** **`0`**

---

## 2. Visual & Behavioral Issues Recorded for Responsive Redesign Phase

Despite zero horizontal overflow, visual inspection and DOM measurements revealed meaningful responsive UX defects:

1. **Micro-type degradation on narrow viewports (`PLS-005`):**
   - `320px–380px`: `.wordmark__text > small` drops to `4.5px`, `.concept-ribbon` drops to `5px`, `.product-card__meta .eyebrow` drops to `5px`, `.product-card__bottom` drops to `7px`, `.button` drops to `7px`.
   - `390px`: `.form-grid input, select, textarea` compute to `10px` (below Safari's `16px` zoom threshold).
2. **Cramped 2-column product cards at `320px` (`PLS-005`, `PLS-006`):**
   - With `18px` gutters and `13px` gap, each product card is `~135px` wide on `320px` phones, squeezing `"Price on Enquiry"` + `"Discover"` onto tight `7px` rows and shrinking heart button to `33×33px` and collection arrow to `23×23px` (at `≤380px`).
3. **Tablet `1024px` under-utilization:**
   - `.product-grid` switches directly from `2` columns (`≤1120px`) to `4` columns (`>1120px`) — leaving oversized 2-column cards on `1024px` tablets/laptops where 3 or 4 columns fit naturally.
4. **Mobile navigation drawer offset & scroll lock (`PLS-014`):**
   - Verified at `320×640`: `headerBottom = 91px` (ribbon `22px` + header `68px`), while `#mobile-navigation` starts at `navTop = 68px`, tucking the top `23px` of the drawer behind the sticky header.
   - `document.body.classList.contains('has-modal')` is `false` and body `overflow` remains `clip visible`, allowing background page scroll while drawer is open.
5. **Above-the-fold hero portrait hidden on initial load (`PLS-013`):**
   - Screenshots at `320px`, `768px`, `1024px`, and `1920px` captured ~100ms after load showed an empty burgundy column where `.hero__visual` resides because `<Reveal delay={0.12}>` initializes at `opacity: 0`.
6. **Desktop hero height exceeds `900px` fold (`PLS-020`):**
   - At `1440×900`, `.hero` (`890px`) + ribbon (`25px`) + header (`82px`) = `997px`, pushing `.scroll-cue` below the fold.
7. **Hero photo framing & section max-width at `1920px` (`PLS-016`):**
   - At `1920px`, hero/editorial sections stretch edge-to-edge (only `.site-header__inner` caps at `1680px` and `.site-footer__top` caps at `1500px`). Portrait `object-fit: cover` defaults to `center` crop on Bridal Edit / World / Story Interlude, cutting off heads/faces.
8. **Touch targets `< 44×44px` (`PLS-006`):**
   - `39` undersized interactive targets measured on mobile `/` (`390×844`), `15` on mobile `/contact`.
   - `43` undersized interactive targets measured on desktop `/` (`1440×900`), `21` on desktop `/contact`.
9. **Mobile lightbox arrow placement:**
   - Visually verified in CSS (`top: auto; bottom: 14px; left/right: calc(50% - 50px)`), cleanly separating buttons on multi-image lookbook previews; hidden on single-image product previews after Phase 01 fix.

---

## 3. Recommended Phase Targets

- **Phase 03 (Accessibility & Typography):** Enforce readable fluid font floor (`>=12px` labels, `16px` mobile inputs), expand all touch targets to `>=44×44px`, resolve contrast ratios.
- **Phase 04 (Hero, Header & Navigation):** Fix mobile drawer offset & body scroll lock, fix hero `Reveal` opacity flash, refine fold sizing & `1920px` max-width framing, highlight active `Collections` link for sub-collections.
- **Phase 06 (Product Grid & Cards):** Single-column or spacious layout at `320px–375px`, 3-column intermediate breakpoint around `900px–1120px`, balance featured product count.
- **Cross-browser / Real-device matrix (Phase 18):** Verify WebKit/iOS Safari (auto-zoom check, `100svh`, sticky header + ribbon, video playback) and Firefox.
