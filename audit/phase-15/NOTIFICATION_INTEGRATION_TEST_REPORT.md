# Notification Integration Test Report — Prem Lehanga Studio (Phase 15)

## 1. Automated Mocked Provider & Security Tests (`tests/notifications.test.mjs`)

> **Transparency Note:** All external Resend and Meta Graph API calls in automated tests used **isolated mock `fetchImpl` adapters**. **Zero** emails or WhatsApp messages were sent to real customers, and **live external provider verification has NOT yet been executed** because owner credentials/domains/templates are not configured.

**Result:** **7 / 7 Phase 15 suites passed** (`npm run test:unit` total: **37 / 37 passed**, `1,004.9ms`).

Verified scenarios:
1. Accurate `Asia/Kolkata` UTC reminder timestamp conversion (`2027-02-10 11:00 IST` → `2027-02-10T05:30:00.000Z`).
2. Secret & Bearer token redaction (`[REDACTED]`) before error persistence.
3. Unconfigured providers honestly keep outbox rows `Pending` with `0` retry attempts burned, omit invented studio recipients, hide public `whatsappEnquiry` (`enabled: false, url: null`), and fail closed with **HTTP 503** on `POST /api/jobs/notifications/process`.
4. Full appointment lifecycle (`request_received` + idempotent replay dedupe → `confirmed` + scheduled reminders → `rescheduled` cancelling old reminders → `cancelled` stopping active reminders), exact Resend `Idempotency-Key` + Burgundy HTML (`#3B0C1D`) + plain-text payload, exact WhatsApp Cloud API E.164 digits + `type: "template"` payload, concurrent workers claiming jobs exactly once, stale worker lease recovery (`> 5m`), `CRON_SECRET` enforcement (`401` wrong / `200` valid), and live Resend domain verification probe.
5. Error classification: `429` rate limit classified retryable with `next_retry_at` backoff; `401` invalid credentials classified non-retryable; appointment creation succeeds (`201`) despite provider failure.
6. Webhook security: WhatsApp `GET` challenge (`403` wrong / `200` match), WhatsApp `POST` `X-Hub-Signature-256` (`403` forged / `200` valid updating `Delivered` + `delivered_at`), duplicate event deduplication (`duplicate`), out-of-order downgrade rejection (`ignored_out_of_order` leaving `Delivered` intact), Resend Svix replay window rejection (`401` at `-600s`) and valid signature delivery update.
7. RBAC: `catalogue_manager` blocked (`403`); `viewer` read-only (`403` on writes); `studio_manager` blocked from owner-only settings (`403`); owner enables verified public WhatsApp click-to-chat number reflected immediately in `/api/public/catalog`.

## 2. UI, Responsive & Screenshot QA (`scratch/verify_p15.mjs`)

- Public `/contact` unconfigured WhatsApp button count: **`0`** (zero placeholder numbers rendered).
- `/admin/notifications` 7-viewport sweep (`360, 390, 768, 1024, 1280, 1440, 1920`): **`0` horizontal overflows**, **`0` page errors**.
- Visually inspected `notifications-queue-1440.png`, `notifications-providers-1440.png`, `notifications-templates-1440.png`, and `notifications-390.png` — honest `Disconnected` / `Incomplete` / `Configured` badges, clean 4-card KPI strip, all 8 templates displayed clearly, responsive wrapping on `390px`.

## 3. Database Hygiene

Temporary QA records deleted immediately after testing:

```
CLEANUP_DONE { admins: 0, appointments: 0, outbox: 0, products: 5, auditLogs: 0 }
```

## 4. Genuine External Provider Verification Status

| Channel | Automated Mock Tests | Real External Provider Test |
| --- | :---: | :---: |
| Email (Resend) | Passed | **Not yet run** (awaiting `RESEND_API_KEY` + verified domain) |
| WhatsApp (Meta Cloud API) | Passed | **Not yet run** (awaiting WABA, Phone ID, token, approved templates) |
| Live Webhooks (HTTPS) | Passed (synthetic HMAC) | **Not yet run** (requires deployed HTTPS endpoint) |
