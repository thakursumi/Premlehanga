# Scheduled Reminder & Worker Configuration — Prem Lehanga Studio (Phase 15)

## 1. Reminder Policy Defaults (`notification_settings`)

- `reminders_enabled`: `1` (enabled by default, configurable in `/admin/notifications` → **Reminder & Channel Rules**)
- `reminder_hours_before`: `24` (range `1–168` hours)
- `reminder_require_confirmed`: `1` (default: reminders only scheduled for `Confirmed` appointments — never unconfirmed `Pending` requests)
- Timezone math (`localDateTimeToUtcIso`): Converts appointment `preferred_date` + `time_slot` (or `10:00` anchor when preferred-date only) in the appointment's IANA timezone (default `Asia/Kolkata`) accurately to UTC ISO before subtracting `reminder_hours_before`. Past lead windows are skipped automatically.

## 2. Lifecycle Synchronization Rules

- **`Confirmed`**: Schedules reminder jobs (Email if provided, WhatsApp if enabled).
- **`Rescheduled`**: Immediately cancels all prior `Pending`/`Scheduled`/`Failed` reminders for that appointment; schedules fresh reminders for the new time when eligible.
- **`Cancelled` / `Completed` / `No Show`**: Immediately cancels all future `Pending`/`Scheduled`/`Failed` reminders.
- **Pre-Send Worker Guard**: Right before sending any `appointment_reminder`, the worker re-reads `appointments.status` from SQLite and cancels the reminder if the appointment is no longer eligible.

## 3. Persistent Queue Processing (`POST /api/jobs/notifications/process`)

- **No fragile in-memory `setInterval`/`setTimeout` timers** are used — every scheduled job lives in SQLite `notification_outbox` and survives restarts/deploys.
- Protected by `CRON_SECRET` Bearer token (`>= 24` chars). Fails closed with **HTTP 503** when unset and **HTTP 401** when wrong.
- For **Vercel Cron / external scheduler** (once hosted on managed DB + persistent API):
  - Trigger `POST https://<domain>/api/jobs/notifications/process` every 5–15 minutes with `Authorization: Bearer <CRON_SECRET>`.
  - Or run an external worker script/cron container calling the same endpoint.
- Authorized Owners can also trigger a manual single batch pass inside `/admin/notifications` (**Run queue worker**).
