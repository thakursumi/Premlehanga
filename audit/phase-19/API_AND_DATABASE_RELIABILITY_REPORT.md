# API & Database Reliability Report — Prem Lehanga Studio (Phase 19)

## 1. Database Integrity Audit (`data/prem-appointments.sqlite`)

- `PRAGMA integrity_check`: **`ok`**
- `PRAGMA foreign_key_check`: **`[]` (0 violations)**
- `schema_migrations`: **`[1, 2, 3, 4]`**
- **Indexes Verified (13 custom indexes):** `idx_sessions_user`, `idx_history_appointment`, `idx_appointments_date_slot`, `idx_appointments_phone`, `idx_appointments_status`, `idx_audit_created`, `idx_enquiries_status`, `idx_notifications_appointment`, `idx_outbox_appointment`, `idx_outbox_due`, `idx_outbox_provider_msg`, `idx_products_collection`, `idx_webhook_msg`.
- **Orphaned Products:** **`0`**.
- **Online Backup & Restore Test:** Executed `better-sqlite3` `src.backup('/tmp/prem-backup-test.sqlite')` → opened read-only → `integrity_check: ok`, `products: 5` → temp backup deleted cleanly.

## 2. API Surface & Protection Verification

| Plane | Routes | Protection |
| --- | --- | --- |
| Public Storefront | `/api/health`, `/api/public/catalog`, `/api/media/:filename`, `/api/availability`, `/api/appointments`, `/api/appointments/{lookup,cancel,reschedule}` | Rate-limited, strict allow-list validation, `safeDecode`, `nosniff` |
| Webhooks | `GET/POST /api/webhooks/whatsapp`, `POST /api/webhooks/resend` | Raw-body HMAC-SHA256, `503` if unset, replay window + dedupe |
| Scheduled Job | `POST /api/jobs/notifications/process` | `CRON_SECRET` Bearer (`503` if unset, `401` wrong) |
| Admin Auth | `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me` | Salted `scrypt`, hashed `HttpOnly` sessions, rate-limited login |
| Admin Resources | Dashboard, Appointments (+status/note/CSV), Availability, Enquiries, Customers, Products (+CSV), Collections, Media, Content, Settings, Notifications (+status/settings/process/retry/cancel), Users, Audit Logs | Session/Bearer auth + backend RBAC + CSRF `X-Requested-With: PremAdmin` + `safeDecode` + `isSafeMediaUrl` |

## 3. Serverless Caveat (`api/[...route].js`)

`api/[...route].js` correctly documents that `/tmp/prem-appointments.sqlite` is ephemeral on Vercel serverless functions. Migrating to managed Postgres/Turso + object storage (S3/R2) remains a mandatory prerequisite before public serverless deployment.
