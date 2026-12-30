# Phase 02 — Luxury Global Design System

**Project:** Prem Lehanga Studio  
**Phase:** 02 of 20 — Luxury Global Design System and Brand Identity  
**Date:** 2026-12-30  
**Architecture Anchor:** `src/styles.css` → imports `tailwindcss`, `src/styles/tokens.css`, `src/styles/components.css`; motion primitives live in `src/lib/motion.js`.

---

## 1. Strategic Creative Direction

Prem Lehanga Studio is positioned in the **intimate bridal couture atelier** tier: warm Indian royal heritage expressed through museum-grade editorial restraint. Rather than looking like a discount ethnic marketplace (no promo tickers, star-rating clutter, or harsh red sale badges) or a generic SaaS landing page, the visual language pairs **deep Royal Burgundy** signature bands with calm **Premium Ivory**, **Parchment**, and **Pure Warm White** breathing surfaces, accented sparingly with **Champagne Gold**.

---

## 2. Competitive Market Research & Benchmarks

| Reference House | Strengths Studied | Design Principles Adopted (Original Synthesis) | Patterns Intentionally Avoided |
| --- | --- | --- | --- |
| **Sabyasachi** (`sabyasachi.com`, `/pages/heritage-bridal`) | Museum-calm negative space; dramatic serif/grotesque contrast; alternation of grand architectural portraits and macro zardozi textures; minimal navigation | Alternating editorial rhythm, restrained UI chrome, tactile macro craft framing, archival monograph pacing | Pure stark `#FFFFFF`/`#000000` austerity (Prem adopts warmer ivory/burgundy intimacy) |
| **Tarun Tahiliani** (`taruntahiliani.com/collections/ss-26-fashion`) | Thematic house edits (*Ever Bloom*, *Golden Light*); craft-technique taxonomy (Aari, Kashida, Zardozi); silhouette clarity | Clear thematic collection groupings and editorial story notes connecting craftsmanship to occasion | Multi-brand/menswear menu sprawl not yet verified for Prem |
| **KALKI Fashion** (`in.kalkifashion.com`, `/collections/bridal`) | Ceremony-based discovery (Mehendi, Sangeet, Wedding, Reception); high-zoom embroidery inspection; virtual consultation CTAs | Occasion-first collection framing, prominent private-viewing path, zoomable product preview | High-density e-commerce retail clutter |
| **Mohey / Manyavar** (`manyavar.com/en-in/mohey/bridal-lehengas`) | Warm royal palette; vertical portrait ratios preserving lehenga flares; clear store-visit / appointment triggers | Tall portrait aspect ratios (`0.73–0.86`) with `object-position: center top` so heads & flares frame cleanly; prominent appointment section | Heavy retail mega-menus & AI closet badges |
| **Aza Fashions** (`azafashions.com/en-us/wedding`) | Multi-facet filtering (occasion, craft, color, timeline); persistent wishlist mood-boarding; hover image swaps | Clean category pills, search/sort bar, persistent wishlist synchronization across pages | Dense multi-designer marketplace metadata |
| **Koskii** (`shop.koskii.com/collections/bridal-wedding-lehengas`) | Crisp vertical product cards; clear breadcrumb trails; effortless mobile discovery | Straightforward breadcrumbs, focused vertical cards, clear inquiry metadata | Announcement discount tickers, promo codes (`FLASH5`), crossed-out MRP badges |

---

## 3. Component & Interaction Architecture Decisions

- **No extra dependencies added:** Existing `react@19.3.1`, `motion@14.6.0`, `lucide-react@1.61.0`, and CSS custom properties fulfill all Phase 02 primitives cleanly without pulling in Radix UI or Embla Carousel prematurely.
  - **Accessible UI Primitive Reference (`radix-ui.com`):** Modal dialog semantics (`role="dialog"`, `aria-modal="true"`), Escape dismissal, `aria-pressed` toggles, `aria-invalid`/`aria-describedby` form validation, and `>= 44×44px` hit areas implemented natively. *(Full focus-trap integration planned for Phase 08 alongside any Radix adoption if complex popovers/drawers require it.)*
  - **Motion Reference (`motion.dev`):** Centralized in `src/lib/motion.js` (`COUTURE_EASE = [0.22, 1, 0.36, 1]`, shared durations, `getRevealProps`, `getPageTransitionProps`) and strictly gated by `useReducedMotion()` / `@media (prefers-reduced-motion: reduce)`.
  - **Carousel Reference (`embla-carousel.com`):** Deferred until verified multi-slide hero/product imagery is available (Phase 03–06), avoiding fake carousels with duplicated placeholder photos.

---

## 4. Visual Identity Summary

- **Color Direction:** **Royal Burgundy × Champagne** (`#3B0C1D`, `#641C35`, `#FAF5ED`, `#C8A575`, `#211719`, `#FFFCF7`, `#73645F`, `#E4D9CA`), augmented with `#7A5A30` (`--palette-champagne-ink`) for WCAG AA (`5.81:1`) gold text on light surfaces and `#DFC49C` (`--palette-champagne-soft`) for dark surfaces (`9.96:1`).
- **Typography Pairing:** **`Cormorant Garamond`** (regular + true italic `400/500/600`) × **`Manrope`** (`400/500/600/700`). Note: Phase 01 discovered `index.html` was missing italic Garamond font files, causing browser-synthesized faux italics — fixed in Phase 02!
- **Accessibility Upgrades Baked Into the Foundation:**
  - Every UI label, nav link, eyebrow, caption, button, breadcrumb, and footer item raised to **`>= 12px`** (eliminating the `4.5px–11px` micro-text defects from Phase 01).
  - Form inputs standardized at **`16px`** (prevents iOS Safari auto-zoom).
  - Primary interactive controls standardized to **`>= 44×44px`** hit areas.
  - All unlayered base CSS resets wrapped in `@layer base` so Tailwind v4 utilities remain usable in later phases without specificity collisions.
  - Dead lookbook CSS classes removed (`.lookbook-preview*`, `.lookbook-tile*`).

---

## 5. Motion Language

| Token | Value | Purpose |
| --- | --- | --- |
| `COUTURE_EASE` | `[0.22, 1, 0.36, 1]` | Weighted, decisive settling for drawers, modals, route transitions |
| `COUTURE_EASE_SOFT` | `[0.2, 0.65, 0.25, 1]` | Gentle deceleration for scroll reveals and image scale |
| `micro` | `180ms` | Color, border, focus, hover states |
| `fast` | `260ms` | Link underlines, modal backdrops, button lift |
| `base` / `drawer` | `380–400ms` | Mobile drawer curtain reveal, modal panel entry |
| `editorial` | `650ms` | Text & section entrance (`y: 18px → 0`, opacity `0 → 1`) |
| `image` | `850ms` | Controlled hover zoom (`scale(1.03)`) inside `.image-frame` |

No bouncing springs, spinning logos, parallax jitter, or blocking animations are used.
