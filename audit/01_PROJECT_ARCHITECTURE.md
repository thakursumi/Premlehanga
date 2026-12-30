# 01 — Project Architecture

**Project:** Prem Lehanga Studio (Independent Website Concept / Preview)  
**Phase:** 01 of 20 — Complete Codebase Audit, Architecture Verification and Regression Protection  
**Audit Date:** 2026-12-30  
**Repository Root:** `/Users/sumitthakur/Desktop/OOPs we did it/Prem Lehanga`  
**Live Preview Reference:** `https://premlehanga.vercel.app/`

---

## 1. Repository Overview

The repository is a compact, single-package, client-side React SPA built with Vite. There is no Git history initialized in this workspace (`fatal: not a git repository`), no backend server, no database, no CMS, and no external API integration beyond Google Fonts and outbound links to Instagram (`@premlehangastudio`).

### File Count Summary (pre-Phase 01 fixes)

| Category | Count | Notes |
| --- | ---: | --- |
| Total project files (excluding `node_modules/`, `dist/`, `test-results/`) | 57 | Includes docs, configs, source, assets, E2E test |
| Source files under `src/` | 28 | 13 components, 8 pages, 5 data modules, 1 context, 1 util (+ `App.jsx`, `main.jsx`, `styles.css` — 31? Exact check: 12 components + 8 pages + 5 data + 1 context + 1 util + `App.jsx` + `main.jsx` + `styles.css` = 30 files) |
| Public static files under `public/` | 17 | 3 brand SVGs, 1 hero JPG, 5 MP4 videos, 5 video poster JPGs, `robots.txt`, `sitemap.xml`, `_redirects` |
| Root config & documentation files | 8 | `package.json`, `package-lock.json`, `index.html`, `vite.config.js`, `vercel.json`, `playwright.config.js`, `README.md`, `ASSET-SOURCES.md`, `.gitignore` (9 with `package-lock.json`) |
| Test files (`e2e/`) | 1 | `e2e/site.spec.js` (11 baseline Playwright tests) |

*(Exact total before Phase 01 additions: 30 `src/` + 17 `public/` + 9 root + 1 `e2e/` = **57 files**.)*

---

## 2. Technology Stack & Versions

| Layer | Technology | Declared / Installed Version | Notes |
| --- | --- | --- | --- |
| Runtime | Node.js / npm | `v20.20.2` / `10.8.2` | Meets `README.md` requirement (`Node.js 20.19+`) |
| UI Framework | `react` / `react-dom` | `^19.3.1` (`19.3.1`) | React 19 with `StrictMode` |
| Routing | `react-router-dom` | `^7.18.4` (`7.18.4`) | Client-side `BrowserRouter` only |
| Animation | `motion` (`framer-motion` under the hood) | `^14.6.0` (`14.6.0`) | Used for `IntroScreen`, `Reveal`, `Lightbox`, `AnimatePresence` route & drawer transitions |
| Icons | `lucide-react` | `^1.61.0` (`1.61.0`) | Custom `InstagramMark.jsx` used for Instagram glyph |
| Bundler / Dev Server | `vite` + `@vitejs/plugin-react` | `^6.4.5` (`6.4.5`) / `^4.7.0` (`4.7.0`) | Static build to `dist/` |
| Styling | Hand-authored CSS (`src/styles.css`) + Tailwind CSS v4 (`tailwindcss` / `@tailwindcss/vite`) | `^4.3.3` (`4.3.3`) | Tailwind imported via `@import "tailwindcss";` — **0 utility classes used in JSX** |
| E2E Testing | `@playwright/test` | `^1.64.1` (`1.64.1`) | Chromium desktop & viewport checks |
| Unit Testing (added Phase 01) | Node built-in `node:test` + `node:assert/strict` | Built into Node `20.20.2` | Zero new dependencies added |
| Backend / Database / Auth | **None** | N/A | Static site; enquiry form prepares local text only |
| Linting / Typechecking | **None configured** | N/A | No ESLint, Prettier, or TypeScript present |

---

## 3. Architecture Diagram

```mermaid
flowchart TD
  HTML["index.html"] --> MAIN["src/main.jsx"]
  MAIN --> CSS["src/styles.css"]
  MAIN --> APP["src/App.jsx"]
  APP --> WISH["WishlistContext (localStorage)"]
  APP --> ROUTER["BrowserRouter"]
  ROUTER --> LAYOUT["SiteLayout.jsx"]
  LAYOUT --> INTRO["IntroScreen (sessionStorage)"]
  LAYOUT --> HDR["Header + Search Panel + Mobile Nav"]
  LAYOUT --> ROUTES["AnimatedRoutes (AnimatePresence)"]
  LAYOUT --> FTR["Footer"]
  ROUTES --> HOME["HomePage (/)"]
  ROUTES --> COLS["CollectionsPage (/collections, /collections/:slug)"]
  ROUTES --> PROD["ProductPage (/product/:slug)"]
  ROUTES --> LOOK["LookbookPage (/lookbook)"]
  ROUTES --> STORY["StoryPage (/our-story)"]
  ROUTES --> CONTACT["ContactPage (/contact)"]
  ROUTES --> WISHP["WishlistPage (/wishlist)"]
  ROUTES --> NF["NotFoundPage (*)"]
  HOME --> DATA["src/data/* (brand, collections, products, videos, lookbook)"]
  COLS --> DATA
  PROD --> DATA
  LOOK --> DATA
  WISHP --> DATA
  HOME --> FORM["EnquiryForm.jsx"]
  CONTACT --> FORM
  FORM --> VAL["src/utils/validation.js (Phase 01)"]
  FORM --> DATES["src/utils/dates.js"]
```

---

## 4. Detailed Subsystem Inventory

### 4.1 Routing Architecture
- `BrowserRouter` wraps `SiteLayout` in `src/App.jsx`.
- SPA route fallbacks configured for both Vercel (`vercel.json` rewrite `/(.*)` → `/index.html`) and Netlify (`public/_redirects`: `/* /index.html 200`).
- `AnimatedRoutes` in `src/components/SiteLayout.jsx` keys `<motion.main>` by `location.pathname` inside `<AnimatePresence mode="wait" initial={false}>`.
- **Gap:** No `ScrollToTop` / scroll restoration component exists on pathname change (`PLS-009`).
- **Gap:** `Collections` `<NavLink>` uses `end={true}`, leaving no top-level active highlight on `/collections/wedding-couture`, `/collections/reception-edits`, or `/collections/sarees-occasion-wear` (`PLS-025`).

### 4.2 State Management & Persistence
- **Wishlist (`src/context/WishlistContext.jsx`):** React Context storing array of product slug strings in `localStorage` under key `prem-lehanga-studio-wishlist`. Deduplicated on read via `new Set(...)` and toggled cleanly via `toggle(slug)` / `remove(slug)`. Safely wrapped in `try/catch` when storage is unavailable.
- **Intro Screen (`src/components/SiteLayout.jsx`):** Uses `sessionStorage` key `prem-intro-seen` (`'1'`). Respects `useReducedMotion()`.
- **Collection filters & search (`src/pages/CollectionsPage.jsx`):** Category/sort in local component state; search term synced to URL query parameter `?search=...` via `useSearchParams`.
- **Enquiry form (`src/components/EnquiryForm.jsx`):** Ephemeral React state only; never persisted to `localStorage`, `sessionStorage`, or any remote server.

### 4.3 Shared Layouts & Components (`src/components/`)
| File | Lines | Purpose | Consumers |
| --- | ---: | --- | --- |
| `SiteLayout.jsx` | 195 | Shell: skip link, `IntroScreen`, sticky `Header`, `HeaderSearchPanel`, `MobileNavigation`, `AnimatedRoutes`, `Footer` | `App.jsx` |
| `EnquiryForm.jsx` | 95 (baseline) | Client-side private viewing note builder (`compact` mode on `/`, full on `/contact`) | `HomePage`, `ContactPage` |
| `ImageCanvas.jsx` | 55 | Textile-inspired inline SVG placeholder fallback when `image` prop is absent | `HomePage`, `CollectionsPage`, `ProductPage`, `ProductCard`, `Lightbox` |
| `Lightbox.jsx` | 41 (baseline) | Full-screen modal image preview with Escape & arrow keys | `LookbookPage`, `ProductPage` |
| `PageMeta.jsx` | 39 | Mutates `document.title`, `meta[name=description]`, `meta[name=robots]` (`noindex, nofollow`), `og:title`, `og:description` | All 8 pages |
| `VideoGallery.jsx` | 37 | Grid of native `<video controls playsInline preload="none">` cards with single-active playback guard | `HomePage` (3 clips), `LookbookPage` (5 clips) |
| `ProductCard.jsx` | 26 | Product card with image, wishlist toggle, category eyebrow, title, index, `Price on Enquiry`, Discover link | `HomePage`, `CollectionsPage`, `ProductPage`, `WishlistPage` |
| `WishlistButton.jsx` | 19 | Accessible toggle button (`aria-pressed`, dynamic `aria-label`) | `ProductCard`, `ProductPage` |
| `Reveal.jsx` | 17 | `motion` scroll-reveal wrapper (`whileInView`, `viewport={{ once: true, amount: 0.16 }}`) | `HomePage` |
| `InstagramMark.jsx` | 9 | Inline SVG Instagram icon | `SiteLayout`, `HomePage`, `ContactPage`, `ProductPage`, `EnquiryForm` |
| `SectionHeading.jsx` | 9 | Eyebrow + optional number + `<h2>` + copy block | `HomePage` |
| `ImageAsset.jsx` | 3 | Thin `<img>` wrapper (`loading="lazy"`, `decoding="async"`) | `HomePage`, `CollectionsPage`, `ProductPage`, `StoryPage`, `ProductCard`, `Lightbox` |

### 4.4 Styling, Design Tokens, Breakpoints & Typography (`src/styles.css`)
- **Brand Tokens (preserved unchanged in Phase 01):**
  - `--wine: #350d1b`
  - `--burgundy: #4c1024`
  - `--gold: #bc9564`
  - `--soft-gold: #d9bc88`
  - `--ivory: #f6f0e6`
  - `--paper: #ede3d4`
  - `--ink: #241b1c`
  - `--plum: #251b20`
  - `--hairline: rgba(76, 16, 36, .18)`
  - `--page-gutter: clamp(22px, 6vw, 96px)`
- **Typography:** Loaded via Google Fonts in `index.html`:
  - Serif display: `Cormorant Garamond` (weights 400, 500, 600; fallbacks: `"Iowan Old Style", "Baskerville", Georgia, serif`)
  - Sans body/UI: `DM Sans` (weights 400, 500, 600, 700; fallback: `Arial, sans-serif`)
- **Breakpoints:**
  - Desktop default: `> 1120px`
  - Compact desktop / landscape tablet: `@media (max-width: 1120px)`
  - Tablet / drawer breakpoint: `@media (max-width: 900px)`
  - Mobile: `@media (max-width: 700px)`
  - Narrow phone: `@media (max-width: 380px)`
  - Reduced motion: `@media (prefers-reduced-motion: reduce)`

### 4.5 Data Sources (`src/data/`)
- `brand.js` (19 lines): Brand name, Instagram handle/URL (`instagramUrl` & `instagramDmUrl` identical), color palette copy, `verifiedContact: false`, studio visit copy.
- `collections.js` (8 lines): 4 illustrative collection groupings (`bridal-lehengas`, `wedding-couture`, `reception-edits`, `sarees-occasion-wear`) + `collectionNote`.
- `products.js` (64 lines): 5 illustrative product records (`demo: true`), 1 image each (poster from local video clip), `getProduct(slug)` helper.
- `videos.js` (49 lines): 5 local MP4 reels (`prem-reel-01`..`05`) with posters, alt text, duration labels, and `mediaNote`.
- `lookbook.js` (10 lines): Maps `videoClips` to 5 portrait lookbook lightbox frames.

### 4.6 Media Assets (`public/assets/`)
| Path | Natural Dimensions | Size | Usage |
| --- | --- | ---: | --- |
| `brand/prem-logo.svg` | Vector `512×512` | 1.4 KB | Header, footer, intro screen, favicon (`#061629` navy bg) |
| `brand/favicon.svg` | Vector `64×64` | 317 B | **Unreferenced** |
| `brand/preview-card.svg` | Vector `1200×630` | 745 B | **Unreferenced** |
| `hero/prem-studio-pair.jpg` | `1149×1532` | 317 KB | Homepage hero, `/our-story`, `og:image` |
| `video/prem-reel-01.mp4` / `-poster.jpg` | Poster `640×1138` | 6.75 MiB / 142 KB | Home video, lookbook, Bridal Lehengas, Crimson Bridal |
| `video/prem-reel-02.mp4` / `-poster.jpg` | Poster `640×1138` | 13.54 MiB / 106 KB | Lookbook, Sarees & Occasion, Midnight Wedding, Story |
| `video/prem-reel-03.mp4` / `-poster.jpg` | Poster `640×1138` | 4.99 MiB / 116 KB | World section, Story interlude, Lookbook, Ivory Lehenga |
| `video/prem-reel-04.mp4` / `-poster.jpg` | Poster `640×1138` | 6.60 MiB / 112 KB | Home video, Lookbook, Wedding Couture, Bridal Edit, Rose Gold |
| `video/prem-reel-05.mp4` / `-poster.jpg` | Poster `640×1138` | 5.99 MiB / 54 KB | Home video, Lookbook, Reception Edits, Blush Reception |
| `collections/`, `lookbook/`, `products/` | Empty directories | 0 B | Reserved drop folders documented in `ASSET-SOURCES.md` |

**Total MP4 payload:** `39,719,475` bytes (`37.88 MiB`).

### 4.7 Environment Variables & Deployment Configuration
- No `.env*` files present; no `import.meta.env` or `process.env` references anywhere in `src/` or `index.html`.
- Vercel SPA rewrite in `vercel.json`; Netlify SPA fallback in `public/_redirects`.
- Build output: `dist/`.
- **Note:** Live deployment `https://premlehanga.vercel.app/` serves bundle hashes `index-C2Ba-gVd.js` / `index-BcF1dDnR.css` (whereas the pre-existing local `dist/` had `index-D7GmCrjC.js` / `index-CllhlbpP.css`). Read-only inspection confirmed both live and local contained the exact same `pattern:"[0-9+() .-]{7,24}"` and `04 ILLUSTRATIVE LOOKS` strings.

---

## 5. Unused Code, Dead CSS & Architectural Risks

1. **Dead CSS selectors (`PLS-031`):** `.lookbook-preview`, `.lookbook-preview__frame`, `.lookbook-preview__frame--2`, `.lookbook-preview__frame--3`, `.lookbook-preview__caption`, `.lookbook-tile`, `.lookbook-tile--2`, `.lookbook-tile--3`, `.lookbook-tile__caption`, plus duplicate `.lookbook-gallery` rule (`display: grid` immediately overridden by `display: block` at `src/styles.css:399-400`).
2. **Unused framework layer (`PLS-032`):** Tailwind CSS v4 is installed and imported, yet 0 utility classes are used. Unlayered resets (`body`, `a`, `button`, `h1-h3`) can override Tailwind `@layer utilities` if Phase 02+ adopts utility classes without migrating resets into `@layer base`.
3. **Unreferenced assets (`PLS-033`):** `public/assets/brand/favicon.svg` and `public/assets/brand/preview-card.svg` are unused (do not delete until confirmed).
4. **No Git VCS in workspace:** Recommend initializing Git or connecting the upstream repo before Phase 02 redesign work so changes can be cleanly diffed, branched, and rolled back.
5. **No backend / CMS separation:** Product, collection, and lookbook data are hardcoded JS arrays; suitable for preview, will need structured API/CMS architecture when real catalogue and booking features arrive.
6. **Zero duplicate React components:** Every component under `src/components/` is actively imported (2+ references each; `ImageCanvas.jsx` is an active fallback component).
