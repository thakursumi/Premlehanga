# Component Style Guide

**Source of Truth:** [components.css](file:///Users/sumitthakur/Desktop/OOPs%20we%20did%20it/Prem%20Lehanga/src/styles/components.css) and [styles.css](file:///Users/sumitthakur/Desktop/OOPs%20we%20did%20it/Prem%20Lehanga/src/styles.css)

---

## 1. Interactive Component Matrix

Every interactive primitive covers **Default, Hover, Focus-visible, Active, Disabled, Loading** (where applicable), and **Mobile (`>= 44×44px`)** states.

| Component | Class(es) | Styling & States |
| --- | --- | --- |
| **Primary Accent Button** | `.button.button--gold` / `.btn--accent` | Champagne `#C8A575` fill, Deep Burgundy `#3B0C1D` text (`7.24:1`), `48px` height, `0px` radius, hover → `#FFFCF7` + `-1px` lift, active → `#DFC49C`, disabled → `50%` opacity + `not-allowed`, loading → `.button--loading` CSS spinner |
| **Primary Brand Button** | `.button.button--burgundy` / `.btn--primary` | Deep Burgundy `#3B0C1D` fill, Warm White `#FFFCF7` text (`16.33:1`), hover → Royal Wine `#641C35` |
| **Secondary Outline (Light)** | `.button.button--outline-dark` / `.btn--secondary` | Hairline Burgundy border, hover fills Burgundy with Warm White text |
| **Secondary Outline (Dark)** | `.button.button--outline-light` / `.btn--secondary-inverse` | Soft Ivory border on Burgundy/Wine, hover → Champagne Soft border & subtle wash |
| **Tertiary Text CTA** | `.button.button--text-light` | Transparent with subtle arrow slide on hover |
| **Underlined Text Link** | `.text-link` / `.text-link--light` | `44px` hit height, bottom hairline (`#7A5A30` on light, `#DFC49C` on dark), diagonal arrow nudge |
| **Icon Button** | `.icon-button` | `44×44px` circular hit target, soft burgundy hover tint, `scale(0.95)` active |
| **Wishlist Toggle** | `.wishlist-button` / `.product-card__heart` | `44×44px` circular target, `aria-pressed` fill switch to Burgundy/Warm White, crisp dark scrim over photography |
| **Navigation Link** | `.nav-link` (`.is-active`) | `12px` Manrope medium, `44px` height, sliding underline (`right: 100% → 0`) |
| **Product Card** | `.product-card` | Portrait `0.73` (`0.8` tablet) `object-position: center top`, gentle `1.03` hover zoom, Champagne Ink eyebrow, Cormorant title, `Price on Enquiry`, subtle hairline divider |
| **Collection Card** | `.collection-card` | Staggered vertical editorial mosaic (`.collection-card--2`, `--4` offset), `44×44px` circular arrow rotates `45deg` & fills Burgundy on hover |
| **Image Frame** | `.image-frame` | Overflow-clipped warm parchment backdrop with `850ms` eased hover zoom |
| **Section Heading** | `.section-heading` (`--dark`) | Tracked eyebrow + optional index + fluid Cormorant `<h2>` with italic wine/champagne emphasis |
| **Form Controls** | `.enquiry-form`, `.form-grid` | `48px` height (`104px` textarea), `0px` radius, `16px` font size (no iOS zoom), hover border → Champagne, focus → `2px` Champagne Soft ring, disabled `55%` opacity, `[aria-invalid="true"]` → `#F4C7C3` border & soft wash |
| **Error Feedback** | `.form-error-summary`, `.field-error`, `.error-state` | `13px` Manrope, `3px`/`2px` left accent rule, WCAG AAA (`10.99:1` dark, `6.86:1` light), `role="alert"` |
| **Success Notification** | `.request-ready`, `.toast--success` | Left accent rule (`#BFE0CE`), `role="status"` / `aria-live="polite"`, clear action buttons |
| **Dialog / Lightbox** | `.lightbox` | Deep overlay `rgba(26,9,15,.92)`, `48×48px` (`44px` mobile) close/arrow buttons, prev/next hidden on single-image items |
| **Mobile Drawer** | `.mobile-navigation` | Full-viewport curtain (`clip-path`), numbered Cormorant links (`60px` rows), Instagram footer CTA |
| **Tooltip** | `.tooltip` / `.tooltip__content` | Deep Burgundy surface, Champagne hairline, reveals cleanly on `:hover` & `:focus-within` |
| **Accordion** | `.accordion` / `__item` / `__trigger` / `__panel` | Hairline editorial dividers, `56px` trigger height, Cormorant title, Manrope answer copy |
| **Loading Skeleton** | `.skeleton` | Parchment block with understated warm-white shimmer sweep |
| **Empty State** | `.empty-state` / `.collection-empty` / `.wishlist-empty` | Centered editorial ornament, Cormorant headline, concise CTA |

---

## 2. Focus & Accessibility Standard

- All interactive controls use `:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 3px; }` — never stripped without replacement.
- `prefers-reduced-motion: reduce` collapses animation, transition, and smooth-scroll durations to `0.01ms`.
- Sharp rectangular corners (`0px`) maintain an unmistakable luxury fashion house silhouette rather than generic mobile-app pills.
