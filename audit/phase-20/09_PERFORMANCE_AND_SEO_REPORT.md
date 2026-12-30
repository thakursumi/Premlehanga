# 09 — Performance & SEO Report — Prem Lehanga Studio (Phase 20)

## Actual Measured Production Build Sizes (`vite@6.4.6`)

- `dist/index.html` — `1.53 kB` (`0.69 kB` gzip)
- `dist/assets/index-*.css` — `173.03 kB` (`27.48 kB` gzip)
- `dist/assets/index-*.js` — `636.26 kB` (`192.55 kB` gzip) *(informational `>500 kB` raw warning)*
- `dist/assets/AdminApp-*.css` — `15.62 kB` (`3.50 kB` gzip, **lazy chunk**)
- `dist/assets/AdminApp-*.js` — `106.34 kB` (`23.87 kB` gzip, **lazy chunk**)

## Media & Loading Safeguards

- `99` responsive AVIF/WebP/MozJPEG variants integrated with explicit dimensions and `srcSet`.
- `5` lookbook `.mp4` reels remain strictly `preload="none"` (`0` `.mp4` requests on initial load; note `38.48 MiB` unoptimized masters because `ffmpeg` is not installed locally).

## SEO Status (Intentionally Restricted Pre-Launch)

- Unique per-route `<title>`, meta descriptions, and Open Graph tags via `PageMeta.jsx`.
- `<meta name="robots" content="noindex, nofollow">` **intentionally preserved** until official studio launch is authorized.
- Sitemap (`sitemap.xml`), canonical URLs, and verified `LocalBusiness` JSON-LD are deferred until verified domain/address/hours/phone and official imagery are approved (never index `/admin/*`, `/wishlist`, or appointment records).
- **Not Executed:** No **Lighthouse** score or field **Core Web Vitals** measurement was run in this environment (zero fabricated scores reported).
