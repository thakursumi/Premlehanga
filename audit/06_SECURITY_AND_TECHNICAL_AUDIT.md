# 06 — Security, Accessibility & Technical Health Audit

**Phase:** 01 of 20  
**Scope:** Static source scan, dependency vulnerability audit (`npm audit`), live HTTP header inspection (`curl -sSI https://premlehanga.vercel.app/`), WCAG contrast calculation, client-side storage review, and asset/build health checks.

---

## 1. Secret Exposure & Unsafe Code Scan

Searched all files in `src/`, `index.html`, `vite.config.js`, `vercel.json`, `public/robots.txt`, `public/sitemap.xml`, and `e2e/` for:
`API_KEY`, `SECRET`, `TOKEN`, `PASSWORD`, `PRIVATE_KEY`, `AWS_`, `SUPABASE_`, `FIREBASE_`, `STRIPE_`, `OPENAI_`, `VITE_`, `process.env`, `import.meta.env`, `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, `new Function`, `localStorage`, `sessionStorage`, `console.*`.

| Check | Result | Evidence |
| --- | :---: | --- |
| Hardcoded secrets / API keys / tokens | PASS | `0` matches |
| `.env*` files committed or present | PASS | `0` files found; `.env*` is in `.gitignore` |
| Exposed env variables (`VITE_*`, `process.env`) | PASS | `0` matches |
| Unsafe HTML injection (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`) | PASS | `0` matches — React JSX escaping is used everywhere |
| External links (`target="_blank"`) | PASS | All 10 occurrences include `rel="noreferrer"` (which implies `noopener` in modern browsers) and point exclusively to `https://www.instagram.com/premlehangastudio/` |
| Unsafe logging (`console.log/warn/error/debug`) | PASS | `0` matches in `src/` |
| Customer PII persistence in `localStorage` | PASS | `localStorage` stores only wishlist slug strings (`prem-lehanga-studio-wishlist`); `sessionStorage` stores only `'prem-intro-seen' = '1'`. Enquiry form never writes PII to storage or network. |
| Storage error handling | PASS | Both `WishlistContext.jsx` and `SiteLayout.jsx` wrap storage access in `try/catch`, and `WishlistContext` filters non-string entries and deduplicates via `new Set()` |
| Input validation | **PASS (Fixed in Ph 01)** | Baseline `pattern` threw `SyntaxError` under `v` flag and allowed `"not-a-phone"`, `"-------"`, `"+91 1234"`, whitespace-only `name`/`occasion`. Fixed via `src/utils/validation.js` (`PLS-002`, `PLS-003`). |
| XSS via URL `?search=` param | PASS | Rendered purely as controlled React input value and substring filter; never injected as HTML or regex (`new RegExp` not used) |
| Protected routes / auth | N/A | Public static concept site; no admin or private routes exist yet |
| Error boundaries | Gap (Low/Med) | No React `ErrorBoundary` wrapping route tree; runtime error would blank the root. Recommended for Phase 02/18 hardening. |

---

## 2. Dependency Vulnerability Audit (`npm audit`)

Ran `npm audit --json` against `package-lock.json` (`162` total packages: `14` prod, `149` dev, `76` optional). **No automatic or breaking upgrades were applied in Phase 01.**

| Package | Direct? | Severity | Advisory | Summary & Real-World Applicability | Issue ID |
| --- | :---: | :---: | --- | --- | :---: |
| `vite` (`6.4.5`, fix `>=6.4.6`) | Yes (dev) | **Critical** | `GHSA-p4f5-76q4-ffq7` | Network-exposed dev server permits RCE. **Static Vercel prod build unaffected.** Directly relevant locally because `package.json` passes `--host 0.0.0.0` to `dev` and `preview`! Patch upgrade + binding to `127.0.0.1` strongly recommended in Phase 02. | `PLS-001` |
| `react-router` / `react-router-dom` (`7.18.4`, fix `>=7.18.5`) | Yes (`react-router-dom`) | **High** | `GHSA-2rq8-3rm6-2w8f` & `GHSA-qhgm-jj2j-75wj` | SSR route-manifest DoS & vendored `turbo-stream` prototype pollution. **Low runtime exposure currently** because app is client-side `BrowserRouter` SPA with no SSR or turbo-stream loaders. Upgrade to `>=7.18.5` in Phase 02 before adding any SSR/data-router features. | `PLS-004` |
| `semver` (`6.0.0–6.3.1`, fix `>=6.3.2`) | No (dev transitive) | **Moderate** | `GHSA-rfgr-cjwv-66j6` | ReDoS in range parsing. Build/dev tooling only; resolve alongside dependency pass in Phase 02. | `PLS-029` |

**Note:** `npm audit` metadata reports `4` vulnerable packages (`1` critical, `2` high, `1` moderate, `0` low, `0` info).

---

## 3. Live Deployment HTTP Security Headers

Read-only `curl -sSI https://premlehanga.vercel.app/` (no form submission, no mutation):

| Header | Observed Value | Status |
| --- | --- | :---: |
| `strict-transport-security` | `max-age=63072000; includeSubDomains; preload` | PASS (Vercel default) |
| `content-security-policy` | *Missing* | **GAP (`PLS-010`)** |
| `x-content-type-options` | *Missing* | **GAP (`PLS-010`)** |
| `referrer-policy` | *Missing* | **GAP (`PLS-010`)** |
| `x-frame-options` | *Missing* | **GAP (`PLS-010`)** |
| `permissions-policy` | *Missing* | **GAP (`PLS-010`)** |

Also note `vercel.json` currently contains only SPA `rewrites` — no `headers` block. Note that when adding CSP in Phase 18, allowlist `https://fonts.googleapis.com`, `https://fonts.gstatic.com`, and `'self'` media/images appropriately.

---

## 4. Accessibility Technical Metrics (WCAG Contrast & DOM)

### Computed Contrast Ratios (actual CSS token pairs)
| Foreground / Background Pair | Ratio | WCAG AA (`4.5:1`) |
| --- | ---: | :---: |
| `--ivory` (`#f6f0e6`) on `--burgundy` (`#4c1024`) | `13.17:1` | PASS |
| `--soft-gold` (`#d9bc88`) on `--wine` (`#350d1b`) | `9.39:1` | PASS |
| `--wine` (`#350d1b`) on `--soft-gold` (`#d9bc88`) (`.button--gold`) | `9.39:1` | PASS |
| `--soft-gold` (`#d9bc88`) on `--burgundy` (`#4c1024`) | `8.17:1` | PASS |
| `rgba(246,240,230,.75)` on `--burgundy` (hero description) | `7.88:1` | PASS |
| `rgba(36,27,28,.74)` on `--ivory` (`.nav-link`) | `6.67:1` | PASS |
| `rgba(246,240,230,.55)` on `--wine` (footer bottom) | `5.29:1` | PASS |
| `rgba(246,240,230,.48)` on `--wine` (`.form-privacy`) | `4.32:1` | FAIL (normal text) |
| `rgba(246,240,230,.48)` on `--burgundy` (`.hero__bottom-note`) | `4.00:1` | FAIL (normal text) |
| `rgba(76,16,36,.55)` on `--paper` (collection eyebrow) | `3.45:1` | FAIL (normal text) |
| `rgba(36,27,28,.54)` on `--paper` (`.filter-context`) | `3.45:1` | FAIL (normal text) |
| `rgba(246,240,230,.40)` on `--wine` (input placeholder) | `3.38:1` | FAIL (normal text) |
| `rgba(36,27,28,.52)` on `--ivory` (`.breadcrumbs`) | `3.36:1` | FAIL (normal text) |
| `rgba(36,27,28,.52)` on `--paper` (`.editorial-note`) | `3.26:1` | FAIL (normal text) |
| `rgba(36,27,28,.45)` on `--ivory` (product thumb note) | `2.77:1` | **FAIL** |
| `rgba(76,16,36,.42)` on `--ivory` (`.section-heading__number`) | `2.52:1` | **FAIL** |
| `--gold` (`#bc9564`) on `--ivory` (`.eyebrow`) | `2.43:1` | **FAIL** |
| `--gold` (`#bc9564`) on `--paper` (`.eyebrow`) | `2.17:1` | **FAIL** |

*(Phase 01 newly introduced `.field-error` & `.form-error-summary` use `--soft-gold` / `--ivory` on `--wine` = `9.39:1`–`13.17:1` at `12px`.)*

### Semantic Structure Checks
- `<h1>` count per page: `1` (PASS across all 18 routes)
- `<main>` landmark count: `1` (PASS)
- Skip link (`.skip-link` → `#main-content`): Present (PASS)
- Images missing `alt` attribute: `0` (PASS)
- `prefers-reduced-motion: reduce`: Respected in CSS and via `useReducedMotion()` in `motion` components (PASS)
- Minimum font size: `6px` desktop / `5px` mobile (`4.5px` CSS at `≤380px`) — **FAIL (`PLS-005`)**
- Interactive targets `< 44×44px`: `43` desktop `/`, `39` mobile `/` — **FAIL (`PLS-006`)**
- Lightbox focus trap & return focus: Absent — **FAIL (`PLS-023`)**

---

## 5. Build, Lint & Asset Health

| Check | Status | Details |
| --- | :---: | --- |
| Dependency tree (`npm ls --depth=0`) | PASS | Clean, no unmet peers |
| Type checking (TypeScript) | Not configured | Plain JS/JSX repository (`PLS-035`) |
| ESLint | Not configured | No linter config or script (`PLS-035`) |
| Production build (`vite build`) | PASS | Clean build (`dist/index.html` 1.50 kB, `dist/assets/index-BkIlD-W3.css` 65.15 kB, `dist/assets/index-BEzT8-AQ.js` 478.04 kB; 2.16s) |
| Referenced assets exist in `public/` | PASS | 12/12 referenced `/assets/...` files exist |
| Broken internal links | PASS | 0 broken out of 15 unique internal routes |
| Unreferenced public assets | INFO (`PLS-033`) | `favicon.svg`, `preview-card.svg`, empty `sitemap.xml` |
| Video payload weight | INFO (`PLS-021`) | 5 MP4s = `37.88 MiB` total (`prem-reel-02.mp4` = `13.54 MiB`), mitigated initially by `preload="none"` |
| Bundle-size note | INFO | JS bundle `478.04 kB` (`149.98 kB` gzip) largely driven by React 19 + Router 7 + `motion` (`framer-motion`) |
