# Design Tokens Reference

**Source of Truth:** [tokens.css](file:///Users/sumitthakur/Desktop/OOPs%20we%20did%20it/Prem%20Lehanga/src/styles/tokens.css)  
**Motion Source of Truth:** [motion.js](file:///Users/sumitthakur/Desktop/OOPs%20we%20did%20it/Prem%20Lehanga/src/lib/motion.js)

---

## 1. Primitive & Semantic Color Tokens

### Primitives
| Token | Value | Purpose |
| --- | --- | --- |
| `--palette-burgundy` | `#3b0c1d` | Primary deep burgundy |
| `--palette-wine` | `#641c35` | Secondary royal wine |
| `--palette-burgundy-deep` | `#2a0714` | Deep tonal anchor (footer, drawer, modal backdrop) |
| `--palette-ivory` | `#faf5ed` | Primary editorial background |
| `--palette-parchment` | `#f1e8db` | Secondary warm band background |
| `--palette-warm-white` | `#fffcf7` | Elevated surface / crisp inverse ink |
| `--palette-champagne` | `#c8a575` | Champagne gold accent fill / border |
| `--palette-champagne-soft` | `#dfc49c` | Accessible champagne on dark surfaces (`9.96:1` on `#3b0c1d`) |
| `--palette-champagne-ink` | `#7a5a30` | Accessible antique gold text on light surfaces (`5.81:1` on `#faf5ed`) |
| `--palette-espresso` | `#211719` | Primary body ink (`16.11:1` on `#faf5ed`) |
| `--palette-muted` | `#73645f` | Muted text on ivory/warm-white (`5.21:1` / `5.52:1`) |
| `--palette-muted-soft` | `#62544f` | Muted text on parchment (`5.97:1`) |
| `--palette-border` | `#e4d9ca` | Soft hairline divider |
| `--palette-border-strong` | `#c8baa6` | Interactive border |
| `--palette-success` / `-light` | `#275845` / `#bfe0ce` | Success states (light/dark surfaces) |
| `--palette-error` / `-light` | `#9e2a2b` / `#f4c7c3` | Error states (light/dark surfaces) |

### Key Semantic Aliases
- **Backgrounds:** `--color-bg-primary`, `--color-bg-secondary`, `--color-bg-surface`, `--color-bg-brand`, `--color-bg-brand-alt`, `--color-bg-brand-deep`, `--color-bg-header`, `--color-bg-header-scrolled`, `--color-bg-overlay`, `--color-bg-disabled`
- **Text:** `--color-text-heading`, `--color-text-body`, `--color-text-muted`, `--color-text-muted-paper`, `--color-text-accent`, `--color-text-inverse`, `--color-text-inverse-bright`, `--color-text-inverse-muted`, `--color-text-inverse-accent`, `--color-text-disabled`
- **CTAs:** `--color-cta-primary-bg` / `-hover` / `-text`, `--color-cta-accent-bg` / `-hover` / `-text`, `--color-cta-outline-light`, `--color-cta-outline-dark`
- **Borders & Focus:** `--color-border-subtle`, `--color-border-default`, `--color-border-brand`, `--color-border-accent`, `--color-border-accent-soft`, `--color-focus-ring`, `--color-focus-ring-light`
- **Status:** `--color-state-success`, `--color-state-success-bg`, `--color-state-success-inverse`, `--color-state-error`, `--color-state-error-bg`, `--color-state-error-inverse`, `--color-state-error-inverse-bg`

---

## 2. Typography Tokens

| Token | Value | Computed Range | Line-Height / Tracking |
| --- | --- | --- | --- |
| `--font-serif` | `"Cormorant Garamond", "Iowan Old Style", "Baskerville", Georgia, serif` | — | Display / editorial headings / wordmark |
| `--font-sans` | `"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif` | — | Body / UI / forms / metadata |
| `--text-display` | `clamp(2.75rem, 5.2vw, 4.75rem)` | `44px – 76px` | `0.94–0.96`, `-0.03em` |
| `--text-h1` | `clamp(2.5rem, 5vw, 4.5rem)` | `40px – 72px` | `0.96`, `-0.028em` |
| `--text-h2` | `clamp(2.125rem, 4.1vw, 3.75rem)` | `34px – 60px` | `1.02`, `-0.028em` |
| `--text-h3` | `clamp(1.375rem, 2.2vw, 1.875rem)` | `22px – 30px` | `1.08` |
| `--text-h4` | `clamp(1.25rem, 1.6vw, 1.5rem)` | `20px – 24px` | `1.15` |
| `--text-h5` | `1.125rem` | `18px` | `1.3` (sans semibold) |
| `--text-h6` | `1rem` | `16px` | `1.35` (sans semibold) |
| `--text-lead` | `clamp(1.1875rem, 1.5vw, 1.375rem)` | `19px – 22px` | `1.35–1.4` (serif) |
| `--text-body` | `0.9375rem` | `15px` | `1.72` |
| `--text-body-sm` | `0.875rem` | `14px` | `1.55–1.7` |
| `--text-nav` | `0.75rem` | `12px` | `0.04em` tracking |
| `--text-product-title` | `clamp(1.1875rem, 1.7vw, 1.5rem)` | `19px – 24px` | `1.12` (serif) |
| `--text-product-meta` | `0.8125rem` | `13px` | `1.4` |
| `--text-button` | `0.75rem` | `12px` | `0.11em` uppercase |
| `--text-label` | `0.75rem` | `12px` | `0.06em` |
| `--text-input` | `1rem` | `16px` | Prevents iOS Safari auto-zoom |
| `--text-caption` | `0.75rem` | `12px` | `1.45–1.65` |
| `--text-error` | `0.8125rem` | `13px` | `1.45` |
| `--text-eyebrow` | `0.75rem` | `12px` | `0.16em` uppercase |

---

## 3. Spacing, Containers, Radii, Elevation & Z-Index

- **Spacing Scale (`4px` base):** `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-5` (`20px`), `--space-6` (`24px`), `--space-8` (`32px`), `--space-10` (`40px`), `--space-12` (`48px`), `--space-16` (`64px`), `--space-20` (`80px`), `--space-24` (`96px`), `--space-28` (`112px`).
- **Layout:** `--page-gutter: clamp(1.25rem, 5vw, 5.5rem)`, `--container-max: 90rem` (`1440px`), `--container-wide: 105rem` (`1680px`), `--container-narrow: 48rem` (`768px`), `--section-pad-y: clamp(4.25rem, 7.5vw, 7rem)`, `--header-height: 5rem` (`80px`), `--header-height-mobile: 4.5rem` (`72px`), `--ribbon-height: 2rem` (`32px`), `--tap-target: 2.75rem` (`44px`).
- **Radii:** `--radius-none: 0px`, `--radius-xs: 2px`, `--radius-sm: 4px`, `--radius-full: 9999px`.
- **Elevation:** `--shadow-none`, `--shadow-subtle`, `--shadow-panel`, `--shadow-modal`.
- **Z-Index Layers:** `--z-base: 0`, `--z-content: 1`, `--z-sticky: 20`, `--z-mobile-nav: 29`, `--z-header: 30`, `--z-popover: 35`, `--z-tooltip: 40`, `--z-toast: 60`, `--z-modal: 70`, `--z-intro: 80`, `--z-skip: 100`.

## 4. Responsive Breakpoints

| Breakpoint | Width | Key Layout Shift |
| --- | ---: | --- |
| `--bp-xs` | `<= 420px` | 1-col product/collection cards (no cramping on `320–414px` phones), compact wordmark |
| `--bp-md` | `<= 700px` | Single-col hero/editorial/viewing/lookbook video stacks, bottom lightbox arrows, full-width CTAs |
| `--bp-lg` | `<= 900px` | Tighter editorial gaps, 3-col footer |
| Header Drawer | `<= 1040px` | Drawer nav replaces inline desktop links so `12px` links never crowd |
| `--bp-xl` | `<= 1120px` | 2-col product & collection grids |
| Desktop | `> 1180px` | Full 4-col desktop grid, 3-col video gallery, spacious header |
