# Email Provider Setup Guide — Prem Lehanga Studio (Phase 15)

**Selected Provider:** **Resend** (`POST https://api.resend.com/emails`, HTTP REST API — zero extra npm dependencies on Node 20+).
**Current Status:** **Disconnected / Not Yet Operational** (`RESEND_API_KEY` and `RESEND_FROM_EMAIL` are not yet configured).

## 1. Why Resend

- Single clean transactional email provider compatible with both Node HTTP servers and serverless deployments.
- Native `Idempotency-Key` header support (`24h` deduplication window), passed automatically as `notification_outbox.id`.
- Lightweight `HTML` + plain-text (`text`) transactional delivery with Svix-signed delivery webhooks (`svix-id`, `svix-timestamp`, `svix-signature`).
- Domain verification check endpoint (`GET https://api.resend.com/domains`) allows `/admin/notifications` to distinguish `Verification Required` from `Operational`.

## 2. Owner-Only Setup Steps

1. Create/authorize a Resend account (review current Resend pricing and sending limits in the official dashboard; no free-tier quota is assumed here).
2. Add and verify your studio sending domain (`SPF`, `DKIM`, and `DMARC` DNS records). Do not rely on sandbox `onboarding@resend.dev` addresses for production customers.
3. Create an API key scoped to sending access (`RESEND_API_KEY`).
4. Set `RESEND_FROM_EMAIL` to your verified sender identity (e.g., `Prem Lehanga Studio <bookings@your-verified-domain>`).
5. Create a webhook in Resend pointing to `https://<your-production-domain>/api/webhooks/resend`:
   - Enable events: `email.sent`, `email.delivered`, `email.bounced`, `email.failed`, `email.complained`.
   - Copy the `whsec_...` signing secret into `RESEND_WEBHOOK_SECRET`.
6. Optionally set `STUDIO_NOTIFY_EMAIL` (or update it inside `/admin/notifications` → **Reminder & Channel Rules**) to an authorized studio inbox to receive new appointment/enquiry alerts.

## 3. Verification Procedure

1. Open `/admin/notifications` → **Provider Status** → click **Verify live status**.
   - Calls `GET https://api.resend.com/domains` and confirms the domain matching `RESEND_FROM_EMAIL` reports `status: "verified"`.
   - Unverified domains report `Verification Required` (never falsely `Operational`).
2. Test end-to-end delivery with an explicitly authorized test inbox and confirm both `Accepted by Provider` and subsequent webhook-driven `Delivered`.
