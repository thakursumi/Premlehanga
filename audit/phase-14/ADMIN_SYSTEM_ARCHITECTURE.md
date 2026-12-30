# Admin System Architecture — Prem Lehanga Studio (Phase 14)

## 1. High-Level Topology

Prem Lehanga Studio uses a single repository with two cleanly separated runtime planes sharing one SQLite database (`data/prem-appointments.sqlite` in WAL mode) and Node HTTP API (`server/index.js`, default `http://127.0.0.1:3001`):

- **Public Storefront (`src/pages/*`, `src/context/CatalogContext.jsx`)** — React 19 + Vite 6 SPA served with instant static defaults and overlaid asynchronously from `GET /api/public/catalog`.
- **Admin Console (`src/admin/*`, `src/styles/admin.css`)** — Code-split lazily via `React.lazy()` in `src/components/SiteLayout.jsx` whenever `location.pathname` is `/admin` or starts with `/admin/`. It bypasses the public `Header`, `Footer`, `QuickViewDialog`, and `WishlistToast`.
- **Backend API (`server/apiHandler.js`)** — Unified HTTP router mounting public endpoints (`/api/health`, `/api/public/catalog`, `/api/media/:filename`, `/api/availability`, `/api/appointments*`) and RBAC-protected `/api/admin/*` endpoints.
- **Persistence Layer (`server/db.js`)** — `better-sqlite3` (`12.11.1` / `13.2.0` lock) with versioned transactional migrations (`schema_migrations`), foreign keys enabled, WAL journaling, and 5s busy timeout.

## 2. Production Bundle Separation

`vite build` emits independent chunks so storefront visitors do not download admin JS/CSS:

- `dist/assets/index-*.js` / `dist/assets/index-*.css` — Public storefront bundle.
- `dist/assets/AdminApp-*.js` (`84.58 kB` / `19.55 kB` gzip) / `dist/assets/AdminApp-*.css` (`15.10 kB` / `3.39 kB` gzip) — Lazy admin chunk loaded only on `/admin/*`.

## 3. Core Backend Modules

| File | Responsibility |
| --- | --- |
| `server/db.js` | SQLite connection, PRAGMAs, Migration v1 (appointments) & Migration v2 (admin, catalogue, media, content, settings, audit), idempotent seed invocation. |
| `server/seedCatalog.js` | Idempotent seed preserving the 4 collections, 5 illustrative products, announcement bar, and business settings without overwriting existing edits. |
| `server/adminSecurity.js` | `ROLES`, `ROLE_LABELS`, RBAC `hasPermission()`, salted `scrypt` password hashing/verification, cookie parser, formula-safe CSV serializer, magic-byte image MIME sniffer. |
| `server/adminService.js` | Admin session lifecycle, dashboard SQL aggregations, internal notes, enquiries CRUD, phone-grouped customers, products/collections CRUD, media upload/delete, site content, settings, staff users, audit logs, CSV exports. |
| `server/bookingService.js` | Public booking creation, dynamic DB catalogue validation, capacity/idempotency transactions, lookup/cancel/reschedule, admin appointment status transitions, availability updates. |
| `server/apiHandler.js` | Request routing, JSON body limits (`64 KiB` standard / `8 MiB` base64 media upload), rate limiting, cookie/Bearer auth resolution, CSRF header check, RBAC enforcement, CORS allow-list. |
| `server/createAdmin.js` | CLI provisioning utility (`npm run admin:create`) for creating the initial owner or additional staff accounts. |

## 4. Serverless Deployment Limitation

Local SQLite (`data/prem-appointments.sqlite`) and local disk media (`data/uploads/`) are durable on single-node / persistent-disk hosts and local development. They are **not** durable on Vercel serverless ephemeral `/tmp` filesystems. Migrating to a managed database (Postgres / Turso) and object storage (S3 / Cloudflare R2 / Supabase Storage) is required before public serverless deployment.
