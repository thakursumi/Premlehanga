# 15 — Rollback Procedure — Prem Lehanga Studio (Phase 20)

Objective: Recover rapidly from a faulty release **without losing any customer appointments, enquiries, or audit records created after deployment.**

## 1. Decision Triggers (When to Roll Back)

- `GET /api/health` returns non-`200` or times out for > 2 minutes.
- Public routes (`/`, `/collections`, `/contact`, `/faq`) show blank screen, HTTP `5xx`, or broken assets.
- Appointment creation (`POST /api/appointments`) fails, duplicates slots, or drops records.
- Admin authentication locks out authorized staff unexpectedly or exposes unauthorized data.
- Notification worker enters a retry storm or emits malformed templates.

## 2. Frontend / Serverless App Rollback (Vercel)

1. Open Vercel Dashboard → Project → **Deployments**.
2. Locate the **last known-good Production deployment**.
3. Click **`…` → Instant Rollback** (or **Promote to Production**). This switches traffic back within seconds without rebuilding.
4. **Pause the Notification Cron Temporarily** if the incident involves email/WhatsApp delivery so queued outbox items remain safe in `pending` state until verified.

## 3. Database Compatibility Rules (Protect Post-Deploy Data)

- **Prefer forward-compatible rollbacks:** Because schema migrations `[1..4]` are additive, rolling application code back to a prior compatible release **keeps all newly submitted appointments, enquiries, and audit logs intact.**
- **Do NOT blindly restore an older DB snapshot over live traffic** unless there is confirmed data corruption — doing so erases appointments submitted between snapshot time and rollback time.
- If a destructive DB fault requires snapshot restore:
  1. Place the booking endpoint in temporary maintenance mode (return `503` with clear studio contact notice).
  2. Export any valid rows created after the snapshot (`appointments`, `enquiries`, `notification_outbox`, `audit_logs`) to an encrypted recovery file.
  3. Follow [14_DATABASE_BACKUP_AND_RECOVERY_GUIDE.md](./14_DATABASE_BACKUP_AND_RECOVERY_GUIDE.md) to restore the clean snapshot.
  4. Reconcile and re-import verified post-snapshot customer records, then review notification states before re-enabling the cron worker.

## 4. Credential / Secret Rotation Rollback

If an incident involves suspected exposure of `RESEND_API_KEY`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `CRON_SECRET`, or an admin password:
1. Revoke/rotate the compromised secret immediately at the provider.
2. Update the secret in Vercel Environment Variables and trigger a redeploy.
3. Revoke active admin sessions in `admin_sessions` (deleting rows forces immediate re-login).

## 5. Post-Rollback Verification Checklist

- [ ] `GET /api/health` → `200`.
- [ ] `GET /api/public/catalog` → `200` with expected collection/product counts.
- [ ] Verify `/`, `/collections`, `/product/crimson-bridal-ensemble`, `/faq`, `/contact`, `/admin/login` load with `0` console errors.
- [ ] Confirm unauthenticated admin (`401`/`503`), cron (`401`/`503`), and webhook (`403`/`503`) endpoints remain closed.
- [ ] Confirm recent appointments & enquiries remain intact in `/admin/appointments`.
- [ ] Record incident root cause, timestamp, affected bookings, and corrective fix in a post-incident note before re-deploying.
