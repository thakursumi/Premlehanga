# Notification Architecture — Prem Lehanga Studio (Phase 15)

## 1. End-to-End Outbox Pattern

Prem Lehanga Studio decouples appointment/enquiry writes from external messaging via a persistent **SQLite Transactional Outbox** (`notification_outbox`, Migration v3):

```
Business Event (bookingService / adminService)
   │  (writes appointment/status/enquiry first; never rolls back on mail/WA errors)
   ▼
notificationService.enqueueAppointmentEvent / enqueueEnquiryEvent
   │  (UNIQUE dedupe_key prevents duplicates on retried requests)
   ▼
notification_outbox (SQLite WAL) ◄───────┐
   │                                     │
   ├─ Immediate / Scheduled Jobs         │ Retry w/ Exponential Backoff
   ▼                                     │ (1m → 5m → 15m → 1h)
Atomic Worker Lease (claimNextJobs) ─────┘
   │  (locks row w/ locked_at/locked_by; recovers stale leases > 5 min)
   ▼
Provider Adapters (notificationProviders.js)
   ├─ Resend REST API (Idempotency-Key + HTML/text)
   └─ Meta WhatsApp Cloud API (template-only)
   │
   ▼
"Accepted by Provider" (NOT "Delivered")
   │
   ▼
Verified Webhooks (/api/webhooks/whatsapp, /api/webhooks/resend)
   │  (raw-body HMAC + replay window + dedupe + monotonic status rank)
   ▼
"Delivered" (with delivered_at) or "Failed"
```

## 2. Database Schema (Migration v3)

Preserves existing Phase 13 `notification_events` table untouched for backwards compatibility and adds:

1. **`notification_outbox`** — Complete delivery record (`id`, `dedupe_key UNIQUE`, `appointment_id`, `enquiry_id`, `event_type`, `channel`, `recipient_role`, `recipient_address`, `template_id`, `payload_json`, `status`, `provider`, `provider_message_id`, `scheduled_for`, `attempt_count`, `max_attempts`, `last_attempt_at`, `next_retry_at`, `failure_category`, `failure_message`, `retryable`, `locked_at`, `locked_by`, `delivered_at`, `created_at`, `updated_at`).
2. **`webhook_events`** — Replay/deduplication ledger (`provider`, `event_dedupe_key UNIQUE`, `provider_message_id`, `status_received`, `event_timestamp`, `outcome`, `received_at`).
3. **`notification_settings`** — Singleton (`id = 1`) holding reminder policy, verified studio destinations, public click-to-chat toggle, channel switches, retry limit, and retention days.
4. **`enquiries.assigned_to`** — Added via `ALTER TABLE` for staff follow-up assignment.

## 3. Honest Status Semantics

- `Pending` — Waiting for immediate worker pass or missing provider credentials (does **not** burn retry attempts when unconfigured).
- `Scheduled` — Future reminder waiting until `scheduled_for`.
- `Processing` — Claimed under an active worker lease (`locked_at`, `locked_by`).
- `Accepted by Provider` — Provider HTTP 2xx returned a message ID (`em_*` / `wamid.*`); **does not claim customer receipt**.
- `Delivered` — Set **exclusively** after a cryptographically verified provider webhook confirms delivery (`delivered_at` recorded).
- `Failed` — Permanent or exhausted retryable error with redacted `failure_category` & `failure_message`.
- `Cancelled` — Stopped due to appointment cancellation, reschedule superseding, or admin action.
- `Skipped` — Missing contact, channel disabled, or Meta-approved WhatsApp template not configured.
