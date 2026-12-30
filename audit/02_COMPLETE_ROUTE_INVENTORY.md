# 02 — Complete Route Inventory

**Phase:** 01 of 20  
**Tested Environment:** Local production build (`vite preview` on `http://127.0.0.1:4197`) via headless Chromium (Playwright), plus `npm run test:e2e` on dev server (`http://127.0.0.1:5173`).

---

## 1. Route Matrix (18 Routes Discovered & Tested)

All 15 explicit application routes plus 3 invalid/fallback paths were verified for direct URL load, hard refresh, `<h1>` presence, page title consistency, active navigation highlight, `robots` meta tag, canonical link, JSON-LD presence, console errors, and network failures.

| # | Route | Source Component | Page `<title>` | Rendered `<h1>` | Active Nav State | Refresh Match | Broken Imgs / Network Errors | Notes |
| ---: | --- | --- | --- | --- | --- | :---: | :---: | --- |
| 1 | `/` | `HomePage` | `Home \| Prem Lehanga Studio` | `Where every bride begins her story.` | `Home` | Yes | 0 real (6 lazy off-screen at `y=0`) | `10,174px` tall; 13 `<img>` + 3 `<video poster>` slots |
| 2 | `/collections` | `CollectionsPage` | `Explore Collections \| Prem Lehanga Studio` | `Explore our collections.` | `Collections` | Yes | 0 | SVG placeholder hero erroneously labeled `USER-SUPPLIED STUDIO IMAGE` (`PLS-015`) |
| 3 | `/collections/bridal-lehengas` | `CollectionsPage` | `Bridal Lehengas \| Prem Lehanga Studio` | `Bridal Lehengas` | `Bridal Couture` | Yes | 0 | 1 product displayed |
| 4 | `/collections/wedding-couture` | `CollectionsPage` | `Wedding Couture \| Prem Lehanga Studio` | `Wedding Couture` | **None** (`PLS-025`) | Yes | 0 | 1 product displayed; `Collections` uses `end={true}` |
| 5 | `/collections/reception-edits` | `CollectionsPage` | `Reception Edits \| Prem Lehanga Studio` | `Reception Edits` | **None** (`PLS-025`) | Yes | 0 | 2 products displayed |
| 6 | `/collections/sarees-occasion-wear` | `CollectionsPage` | `Sarees & Occasion Wear \| Prem Lehanga Studio` | `Sarees & Occasion Wear` | **None** (`PLS-025`) | Yes | 0 | 1 product displayed |
| 7 | `/product/crimson-bridal-ensemble` | `ProductPage` | `Crimson Bridal Ensemble \| Prem Lehanga Studio` | `Crimson Bridal Ensemble` | None | Yes | 0 | Single image (`01 / 01`); lightbox prev/next fixed in Phase 01 |
| 8 | `/product/ivory-embroidered-lehenga` | `ProductPage` | `Ivory Embroidered Lehenga \| Prem Lehanga Studio` | `Ivory Embroidered Lehenga` | None | Yes | 0 | Single image (`01 / 01`) |
| 9 | `/product/rose-gold-occasion-edit` | `ProductPage` | `Rose Gold Occasion Edit \| Prem Lehanga Studio` | `Rose Gold Occasion Edit` | None | Yes | 0 | Single image (`01 / 01`) |
| 10 | `/product/midnight-wedding-ensemble` | `ProductPage` | `Midnight Wedding Ensemble \| Prem Lehanga Studio` | `Midnight Wedding Ensemble` | None | Yes | 0 | Single image (`01 / 01`) |
| 11 | `/product/blush-reception-ensemble` | `ProductPage` | `Blush Reception Ensemble \| Prem Lehanga Studio` | `Blush Reception Ensemble` | None | Yes | 0 | Single image (`01 / 01`) |
| 12 | `/our-story` | `StoryPage` | `Our Story \| Prem Lehanga Studio` | `An atelier of possibility.` | `Our Story` | Yes | 0 | Reuses `prem-studio-pair.jpg` & `prem-reel-02-poster.jpg` |
| 13 | `/lookbook` | `LookbookPage` | `The Prem Edit \| Prem Lehanga Studio` | `A celebration of colour and occasion.` | `Lookbook` | Yes | 0 | 5 local videos (`preload="none"`), lightbox works |
| 14 | `/contact` | `ContactPage` | `Private Viewing & Studio Enquiries \| Prem Lehanga Studio` | `A moment to make yours.` | `Visit Studio` | Yes | 0 | Phone pattern SyntaxError fixed in Phase 01 |
| 15 | `/wishlist` | `WishlistPage` | `Saved Designs \| Prem Lehanga Studio` | `Held close, for later.` | None | Yes | 0 | Syncs with `localStorage` across routes |
| 16 | `/collections/does-not-exist` | `CollectionsPage` (invalid branch) | `Collection Not Found \| Prem Lehanga Studio` | `This edit is not here.` | None | Yes | 0 | Clean fallback with link to `/collections` |
| 17 | `/product/does-not-exist` | `ProductPage` (invalid branch) | `Design Not Found \| Prem Lehanga Studio` | `That look is not in this edit.` | None | Yes | 0 | Clean fallback with link to `/collections` |
| 18 | `/invalid-route-check` | `NotFoundPage` (`*`) | `Page Not Found \| Prem Lehanga Studio` | `This moment is elsewhere.` | None | Yes | 0 | Custom 404 screen with `Go back` & `Return home` |

Additional query-parameter route variant verified:
- `/collections?search=Rose%20Gold` — renders filtered result (`Rose Gold Occasion Edit`)
- `/collections?search=ivory` — case-insensitive match (`Ivory Embroidered Lehenga`)

No additional hidden routes exist in `src/components/SiteLayout.jsx`.

---

## 2. Internal Link Integrity

All 15 unique internal `href="/..."` destinations discovered across all rendered pages resolve to valid routes:
- `/`
- `/collections`
- `/collections/bridal-lehengas`
- `/collections/reception-edits`
- `/collections/sarees-occasion-wear`
- `/collections/wedding-couture`
- `/contact`
- `/lookbook`
- `/our-story`
- `/product/blush-reception-ensemble`
- `/product/crimson-bridal-ensemble`
- `/product/ivory-embroidered-lehenga`
- `/product/midnight-wedding-ensemble`
- `/product/rose-gold-occasion-edit`
- `/wishlist`

**Broken internal links:** `0`

---

## 3. Navigation, Transitions & Scroll Behavior

| Check | Result | Details |
| --- | --- | --- |
| Direct URL navigation | PASS | All 18 routes render directly on `vite preview` & `vite dev` |
| Hard refresh | PASS | All 18 routes reload with matching title and `<h1>` |
| Browser Back / Forward | PASS | Verified `/` → `/collections` → `/product/crimson-bridal-ensemble` → back → forward |
| Page transitions | PASS | `AnimatePresence mode="wait"` fades/translates smoothly; reduced motion disables transition duration |
| Scroll restoration | **FAIL (`PLS-009`)** | Navigating from `/` at `scrollY = 2400` to `/product/crimson-bridal-ensemble` landed at **`scrollY = 1535`** instead of `0` |
| Custom 404 HTTP status note | INFO (SPA) | Client-side 404 renders properly; static hosts (`vercel.json` / `_redirects`) return HTTP `200` for SPA rewrites |
| SEO tags across all 18 routes | Preview / Gap | All 18 routes emit `robots: noindex, nofollow` (intentional preview); **0 canonical URLs**, **0 JSON-LD scripts**, **0 `srcset` attributes** |

---

## 4. Console & Network Audit (Baseline vs Post-Fix)

- **Baseline Console Error (`PLS-002`, FIXED):**  
  `Pattern attribute value [0-9+() .-]{7,24} is not a valid regular expression: Uncaught SyntaxError: Invalid regular expression: /[0-9+() .-]{7,24}/v: Invalid character in character class`
- **Page Errors (JS runtime):** `0`
- **Network Failures (HTTP ≥ 400 or failed request):** `0`
- **Post-Fix Console Errors:** `0` (verified in final Playwright verification)
