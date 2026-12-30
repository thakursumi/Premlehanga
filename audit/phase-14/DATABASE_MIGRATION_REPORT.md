# Database Migration Report — Prem Lehanga Studio (Phase 14)

## 1. Migration Summary

Schema migrations are tracked in `schema_migrations` and executed atomically inside SQLite transactions on `openDatabase()` (`server/db.js`).

Verified live on `data/prem-appointments.sqlite`:

| Version | Applied At (UTC) | Scope |
| --- | --- | --- |
| `1` | `2026-12-30T06:46:14.672Z` | Phase 13 booking tables (`availability_config`, `appointments`, `appointment_status_history`, `notification_events`). |
| `2` | `2026-12-30T06:57:33.442Z` | Phase 14 admin, RBAC, audit, enquiries, dynamic catalogue, media, content, settings, plus `appointments.internal_note`. |

## 2. Tables Verified (14 Application Tables + `sqlite_sequence`)

1. `schema_migrations`
2. `availability_config`
3. `appointments` (extended with `internal_note TEXT`)
4. `appointment_status_history`
5. `notification_events`
6. `admin_users` (`role` CHECK constrained to 4 roles, `is_active` CHECK 0/1)
7. `admin_sessions` (`token_hash` PK, `ON DELETE CASCADE` to `admin_users`)
8. `audit_logs` (append-only, indexed on `created_at DESC`)
9. `enquiries` (6-state CHECK constraint, indexed on `status, created_at DESC`)
10. `collections` (PK `slug`, `is_published` CHECK 0/1)
11. `products` (FK `collection_slug REFERENCES collections(slug) ON DELETE RESTRICT`, `price_mode` & `status` CHECK constraints)
12. `media_assets` (unique `filename`, `size_bytes`, `mime_type`, uploader audit)
13. `site_content` (`key` PK, `value_json`, `draft`/`published`)
14. `business_settings` (singleton row `id = 1`)

## 3. Idempotent Initial Seed Verification (`server/seedCatalog.js`)

Observed immediately after restarting the API server on the existing v1 database:

- `collections`: `4` seeded (`bridal-lehengas`, `wedding-couture`, `reception-edits`, `sarees-occasion-wear`)
- `products`: `5` seeded (`crimson-bridal-ensemble`, `ivory-embroidered-lehenga`, `rose-gold-occasion-edit`, `midnight-wedding-ensemble`, `blush-reception-ensemble`)
- `business_settings`: `studio_name = "Prem Lehanga Studio"`, `instagram_handle = "@premlehangastudio"`
- `site_content`: `announcement` (`status = "published"`)
- `admin_users`: `0` (intentionally unseeded; fail-closed HTTP 503 until owner runs `npm run admin:create`)
- `appointments`: `0` existing rows preserved intact

## 4. Compatibility & Safety Notes

- `better-sqlite3` runs with `WAL` journaling, `foreign_keys = ON`, and `busy_timeout = 5000`.
- Dynamic catalogue resolvers in `server/bookingService.js` check live SQLite `collections` and `products` (published-only for new public requests; all rows for historical appointment display). Unpublishing a seeded collection properly blocks new bookings against it without falling back to static defaults.
