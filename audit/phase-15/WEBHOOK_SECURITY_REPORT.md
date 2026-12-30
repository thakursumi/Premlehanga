# Webhook Security Report — Prem Lehanga Studio (Phase 15)

Implemented in `server/webhookSecurity.js` and wired over **raw unparsed body bytes** (`readRawBody`) in `server/apiHandler.js`.

## 1. Meta WhatsApp Business Cloud API (`/api/webhooks/whatsapp`)

- **`GET` Challenge Verification**: Requires `WHATSAPP_WEBHOOK_VERIFY_TOKEN` (`>= 8` chars; returns **503** if unset). Compares `hub.verify_token` using `crypto.timingSafeEqual` (`safeEqualString`) when `hub.mode === 'subscribe'`; returns **403** on mismatch.
- **`POST` Signature Verification**: Requires `WHATSAPP_APP_SECRET` (**503** if unset). Parses `X-Hub-Signature-256: sha256=<64-hex>` (**401** if missing/malformed), computes `HMAC-SHA256(rawBody, WHATSAPP_APP_SECRET)`, and compares using `crypto.timingSafeEqual` (**403** if invalid).
- **Rate Limit**: `120 req/min` per IP (`429` if exceeded).

## 2. Resend / Svix (`/api/webhooks/resend`)

- **`POST` Signature Verification**: Requires `RESEND_WEBHOOK_SECRET` (`whsec_...`; **503** if unset). Validates `svix-id`, `svix-timestamp`, and `svix-signature` headers (**401** if missing).
- **Replay Protection**: Rejects `svix-timestamp` values outside a **300-second (5-minute)** tolerance window (**401**).
- **Cryptographic Verification**: Base64-decodes signing key after stripping `whsec_`, computes `HMAC-SHA256("${svixId}.${svixTimestamp}.${rawBody}")`, and checks against space-separated `v1,<sig>` candidates using `crypto.timingSafeEqual` (**403** if invalid).

## 3. Deduplication & Out-of-Order Protection

- Every verified event records a unique `event_dedupe_key` inside `webhook_events`:
  - WhatsApp: `wa:<wamid>:<status>:<timestamp>`
  - Resend: `resend:<svix-id>`
- Replayed identical webhooks return `outcome: "duplicate"` without mutating `notification_outbox`.
- `shouldApplyWebhookStatus()` enforces monotonic status precedence (`Cancelled` and `Delivered` are terminal for webhooks — late `sent` callbacks are logged as `ignored_out_of_order` and never downgrade `Delivered`).

## 4. Documented Limitations

- Rate limiting is in-memory per Node process (not distributed across serverless instances).
- Signature verification was thoroughly verified with unit tests using synthetic secrets; live end-to-end webhook deliveries require production HTTPS URLs configured in Meta and Resend dashboards.
