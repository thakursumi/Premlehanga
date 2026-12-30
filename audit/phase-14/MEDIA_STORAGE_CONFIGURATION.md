# Media Storage Configuration — Prem Lehanga Studio (Phase 14)

## 1. Current Local Implementation

Uploads via `POST /api/admin/media` are validated and stored safely for single-node development and QA:

- **Maximum file size**: `5 MiB` decoded (`8 MiB` JSON body ceiling to cover base64 overhead).
- **Allowed formats (verified by magic bytes, not extension or MIME header)**:
  - JPEG (`FF D8 FF` → `.jpg`)
  - PNG (`89 50 4E 47` → `.png`)
  - GIF (`GIF87a` / `GIF89a` → `.gif`)
  - WebP (`RIFF....WEBP` → `.webp`)
- **Storage path**: `path.resolve(path.dirname(dbPath), 'uploads')` (defaults to `data/uploads/`).
- **Safe filenames**: Generated via `crypto.randomUUID() + detected.ext` — user-supplied filenames are never used on disk.
- **Serving endpoint**: `GET /api/media/:filename` enforces basename/regex validation, verifies existence in `media_assets`, returns stored `mime_type`, sets `X-Content-Type-Options: nosniff`, and caches publicly for 24h.
- **Reference delete protection**: `DELETE /api/admin/media/:id` checks `products.image` and `collections.image`; returns **HTTP 409** if still referenced.

## 2. Seeded Storefront Assets

Pre-existing Phase 03 responsive assets (`AVIF`/`WebP`/`MozJPEG` under `public/assets/`) remain untouched. When `CatalogContext.jsx` overlays DB rows matching seeded slugs and the `image` URL has not changed, full `avifSrcSet`/`webpSrcSet`/`jpgSrcSet` responsive sets are preserved. When an admin replaces a product or collection image with a new `/api/media/...` upload or external URL, stale `srcSet` values are dropped automatically so the new asset displays cleanly.

## 3. Production Prerequisite (Vercel Serverless)

Vercel serverless functions have an ephemeral `/tmp` filesystem. Local `data/uploads/` **must not** be relied upon for persistent production media uploads. Before public launch, swap the disk read/write calls in `server/adminService.js` (`uploadMedia`, `deleteMedia`) for an object storage provider (e.g., AWS S3, Cloudflare R2, or Supabase Storage) and serve via CDN URLs.
