# Phase 13 — Appointment API Documentation

All responses return JSON with `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`. Maximum request body: **`64 KiB`**.

## Public Endpoints
| Method | Route | Description | Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Runtime health (`database`, `liveSlotsConfigured`, `timezone`) | `200` |
| `GET` | `/api/availability?date=YYYY-MM-DD` | Returns `preferred_date` mode notice when unconfigured, or real remaining slot counts when configured | `200` |
| `POST` | `/api/appointments` | Validates, checks idempotency (`Idempotency-Key`), checks capacity atomically, persists as `Pending`, returns `bookingReference` + one-time `lookupToken` | `201`, `200` (replay), `400`, `409`, `413`, `429` |
| `POST` | `/api/appointments/lookup` | Requires `bookingReference` + (`phone` OR `lookupToken`); returns masked phone & public summary | `200`, `400`, `404`, `429` |
| `POST` | `/api/appointments/reschedule` | Requires customer verification; validates future date & slot capacity; transitions to `Rescheduled` | `200`, `400`, `404`, `409`, `429` |
| `POST` | `/api/appointments/cancel` | Requires customer verification; transitions allowed statuses to `Cancelled` | `200`, `404`, `409`, `429` |

## Authorized Management Endpoints (Phase 14 Foundation)
Requires `Authorization: Bearer <APPOINTMENT_ADMIN_TOKEN>` (`>= 24` chars). **Fails closed with `503` when unset, `401` when missing/invalid.**
| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/admin/appointments?status=&q=` | Lists appointments + status counts |
| `GET` | `/api/admin/appointments/:idOrRef` | Full detail + status history + notification events |
| `PATCH` | `/api/admin/appointments/:idOrRef/status` | Enforces `ALLOWED_TRANSITIONS` & records audit trail |
| `GET` | `/api/admin/availability` | Reads studio availability rules |
| `PATCH` | `/api/admin/availability` | Validates & updates studio hours, capacity, holidays, and `isLiveSlotsConfigured` |
