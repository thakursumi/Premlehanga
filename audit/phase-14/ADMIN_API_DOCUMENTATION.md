# Admin & Public Sync API Documentation — Prem Lehanga Studio (Phase 14)

All endpoints return JSON (`Content-Type: application/json; charset=utf-8`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`) except CSV exports and `/api/media/:filename`.

## 1. Authentication & Security Headers

- **Cookie Session Auth**: `POST /api/admin/auth/login` issues `pls_admin_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=43200`; `Secure` automatically when `x-forwarded-proto: https`). Tokens are SHA-256 hashed in `admin_sessions`.
- **CSRF Header**: All cookie-authenticated mutations (`POST`, `PATCH`, `PUT`, `DELETE`) require `X-Requested-With: PremAdmin` (returns **403** if omitted).
- **Bearer Token Fallback**: Optional `Authorization: Bearer <APPOINTMENT_ADMIN_TOKEN>` (`>= 24` chars env var) maps to `owner`.
- **Fail-Closed Startup**: If `admin_users` is empty and `APPOINTMENT_ADMIN_TOKEN` is unset, protected routes return **503**.
- **Rate Limits (per IP / 15 min)**: Login `15`, public submit `25`, lookup/cancel/reschedule `40`.

## 2. Public Endpoints Added in Phase 14

| Method & Path | Purpose |
| --- | --- |
| `GET /api/public/catalog` | Returns published collections, published products (only under published collections), published `announcement`, and `settings`. |
| `GET /api/media/:filename` | Serves validated uploaded media assets (`UUID.ext`) with stored `Content-Type` and `nosniff`. |

## 3. Admin Authentication Endpoints

| Method & Path | Auth | Behavior |
| --- | --- | --- |
| `POST /api/admin/auth/login` | Public (rate-limited) | Verifies email + `scrypt` password; sets HttpOnly cookie; returns `{ ok, user, expiresAt }`. |
| `POST /api/admin/auth/logout` | Cookie / Bearer | Deletes hashed session row and clears cookie. |
| `GET /api/admin/auth/me` | Any authenticated | Returns current `{ ok, user }`. |

## 4. Protected Admin Resource Endpoints

| Method & Path | Permission | Notes |
| --- | --- | --- |
| `GET /api/admin/dashboard?days=30` | `dashboard:read` | Real SQL KPIs, status distribution, trend (7–365d), collection breakdown, upcoming list, recent enquiries. |
| `GET /api/admin/appointments?status=&q=` | `appointments:read` | Filtered list (max 200) + counts per status. |
| `GET /api/admin/appointments/:idOrRef` | `appointments:read` | Full detail incl. `history`, `notifications`, `internalNote`. |
| `PATCH /api/admin/appointments/:idOrRef/status` | `appointments:write` | Validates `ALLOWED_TRANSITIONS`; appends history + `notification_events` + audit log. |
| `PATCH /api/admin/appointments/:idOrRef/note` | `appointments:write` | Saves private internal note (max 1000 chars). |
| `GET /api/admin/availability` | `availability:read` | Returns current `availability_config`. |
| `PATCH /api/admin/availability` | `availability:write` | Updates working days, times, duration, interval, buffer, capacity, blocked dates, holidays, `isLiveSlotsConfigured`. |
| `GET /api/admin/enquiries?status=&q=` | `enquiries:read` | Filtered enquiries list. |
| `POST /api/admin/enquiries` | `enquiries:write` | Creates manual/DM/phone enquiry record. |
| `PATCH /api/admin/enquiries/:id` | `enquiries:write` | Updates status, internal note, follow-up date, linked appointment. |
| `GET /api/admin/customers?q=` | `customers:read` | Groups appointments by normalized phone number. |
| `GET /api/admin/products?status=&q=` | `products:read` | All products (draft/published/archived). |
| `POST /api/admin/products` | `products:write` | Creates product; validates slug regex and collection FK. |
| `PATCH /api/admin/products/:slug` | `products:write` | Updates metadata, pricing mode/amount, image, SEO, status. |
| `GET /api/admin/collections` | `collections:read` | All collections with active product count. |
| `POST /api/admin/collections` | `collections:write` | Creates collection. |
| `PATCH /api/admin/collections/:slug` | `collections:write` | Updates collection; syncs product `category` titles on rename. |
| `GET /api/admin/media` | `media:read` | Lists uploaded `media_assets`. |
| `POST /api/admin/media` | `media:write` | Accepts base64 data (`<= 5 MiB`); verifies magic bytes; saves UUID filename. |
| `DELETE /api/admin/media/:id` | `media:write` | Returns `409` if referenced by product/collection; deletes disk file & row otherwise. |
| `GET /api/admin/content` | `content:read` | Returns `site_content` map. |
| `PATCH /api/admin/content/:key` | `content:write` | Updates `announcement` (`enabled`, `items[]`, `status`). |
| `GET /api/admin/settings` | `settings:read` | Returns `business_settings` + read-only integration booleans (no secrets). |
| `PATCH /api/admin/settings` | `settings:write` | Validates `https://` for Instagram URL; updates display/contact copy. |
| `GET /api/admin/users` | `users:read` | Owner-only list (excludes `password_hash`). |
| `POST /api/admin/users` | `users:write` | Owner-only creation; password `>= 10` chars hashed with `scrypt`. |
| `PATCH /api/admin/users/:id` | `users:write` | Role/active updates; blocks removing/deactivating last active owner (`409`). |
| `GET /api/admin/audit-logs?action=&limit=` | `audit:read` | Owner-only append-only event log (max 500). |
| `GET /api/admin/exports/appointments.csv` | `exports:appointments` | Formula-safe CSV download (`Content-Disposition: attachment`). |
| `GET /api/admin/exports/products.csv` | `exports:catalogue` | Formula-safe CSV download (`Content-Disposition: attachment`). |
