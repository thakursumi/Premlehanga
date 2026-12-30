# 16 — Monitoring and Maintenance Guide — Prem Lehanga Studio (Phase 20)

> **Transparency Note:** No paid third-party APM, Sentry, Logtail, or uptime-monitoring account is subscribed or wired in the codebase. The procedures below rely on built-in endpoints, admin views, and free/standard hosting controls you can activate after deployment.

## 1. Built-In Health & Diagnostic Endpoints

| Endpoint / Console | Purpose | Expected Healthy State |
| --- | --- | --- |
| `GET /api/health` | Liveness + DB reachability + slot mode + timezone | HTTP `200`, `ok: true`, `database: "sqlite"` *(or managed DB after `EXT-01`)*, `timezone: "Asia/Kolkata"` |
| `GET /api/public/catalog` | Live published catalogue sync | HTTP `200`, expected `collections` (`4+`) & `products` (`5+`) |
| `/admin/notifications` (Owner) | Queue health, failed/stale jobs, live Resend `GET /domains` & Meta `/{phoneId}` probes | `0` stuck `processing` jobs (> 5 min), `0` repeated `failed` rows |
| `/admin/audit-logs` (Owner) | Append-only operational & auth event ledger | Unexpected failed logins or role changes investigated promptly |
| Hosting / Runtime Logs (Vercel) | HTTP `4xx`/`5xx`, uncaught exceptions, cron status | Zero sustained `5xx` spikes; cron returns `200` every 5 min |

## 2. Recommended External Monitoring (To Enable at Go-Live)

1. **Uptime Check:** Poll `GET https://premlehanga.vercel.app/api/health` every 5 minutes and alert studio technical contact on two consecutive non-`200` responses.
2. **Error Tracking (Optional):** Connect Vercel Runtime Log Drains or an authorized error-tracking SDK (scrubbing PII, phone numbers, emails, and authorization headers).
3. **Cron Job Alerting:** Monitor the scheduled `POST /api/jobs/notifications/process` runner so missed executions or non-`200` responses trigger an alert within 15 minutes.
4. **Domain / SSL Renewal:** Verify HTTPS certificate renewal and Resend DNS (`SPF`, `DKIM`, `DMARC`) health monthly.

## 3. Routine Maintenance Cadence

- **Daily (Studio Staff, 5 min):** Check `/admin/appointments` for `Pending` requests, `/admin/enquiries` for upcoming `followUpDate` items, and `/admin/notifications` for any `Failed` deliveries.
- **Weekly (Owner / Manager):** Confirm upcoming blocked dates & special hours in `/admin/availability`; verify database backup completion and `/admin/audit-logs` summary.
- **Monthly (Technical Maintainer):**
  - Run `npm audit` and apply safe patch updates (`npm audit fix`, never blind `--force`).
  - Run `npm run test:unit && npm run build` and smoke-test critical routes.
  - Review inactive admin accounts in `/admin/users` and revoke unused access.
- **Quarterly:** Rehearse backup restore into an isolated staging DB; review Meta WhatsApp template status and Resend sender reputation; rotate `CRON_SECRET` / API tokens if policy requires.

## 4. Incident Response Checklist

1. Confirm whether the outage affects public browsing (`/`), booking (`POST /api/appointments`), admin (`/admin/*`), or notifications (`/api/jobs/notifications/process`).
2. Inspect `/api/health` and hosting runtime logs first.
3. For notification failures: inspect failure reason in `/admin/notifications` (secrets are auto-redacted). Fix provider key/template or pause queue retries; re-queue safely via Admin UI once resolved.
4. For severe regressions after a deploy, execute [15_ROLLBACK_PROCEDURE.md](./15_ROLLBACK_PROCEDURE.md) without discarding post-deploy bookings.
5. Check `PRAGMA integrity_check` / managed DB health metrics after recovery and document root cause.
