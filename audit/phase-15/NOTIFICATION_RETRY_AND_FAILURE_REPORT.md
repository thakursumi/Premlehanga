# Notification Retry, Idempotency & Failure Report — Prem Lehanga Studio (Phase 15)

## 1. Error Classification Matrix (`server/notificationProviders.js`)

| Failure Category | HTTP / Provider Signals | Retryable? | Action |
| --- | --- | :---: | --- |
| `missing_credentials` | Env vars unset | No (deferred) | Kept `Pending` with **0 attempts burned** until configured. |
| `invalid_credentials` | `401` (Resend), `401` / code `190` (Meta) | No | Marked `Failed`; admin alerted to rotate/fix key. |
| `unverified_sender` | `403` / domain not verified (Resend) | No | Marked `Failed`; requires DNS verification. |
| `unapproved_template` | Unset env var or Meta `132000` / `132001` | No | Marked `Skipped` so unapproved templates do not storm API. |
| `invalid_recipient` | `422` (Resend), Meta `131030`/`131026`/`100`, bad format | No | Marked `Failed` immediately. |
| `rate_limited` | `429`, Meta codes `4` / `80007` / `130429` | Yes | Bounded exponential backoff retry. |
| `timeout` | `AbortError` after `10s` | Yes | Bounded exponential backoff retry. |
| `network_error` | Socket / fetch failure | Yes | Bounded exponential backoff retry. |
| `provider_outage` | HTTP `5xx` or missing message ID | Yes | Bounded exponential backoff retry. |
| `permanent_rejection` | Other HTTP `4xx` | No | Marked `Failed`. |

## 2. Retry Backoff & Bounds

- Default `max_attempts`: `4` (configurable `1–8` in `notification_settings`).
- Backoff schedule (`BACKOFF_MS`): `1m` → `5m` → `15m` → `60m`.
- Admins (`owner`, `studio_manager`) can retry eligible `Failed`/`Pending` rows individually — no unrestricted bulk resend exists.

## 3. Concurrency & Crash Recovery

- `claimNextJobs()` runs inside `db.transaction(...).immediate()` and marks each claimed row `Processing` with `locked_at` and `locked_by` atomically, verifying `changes === 1`. Concurrent workers cannot double-claim the same job.
- Stale leases (`status = 'Processing'` and `locked_at < now - 5 min`) are automatically released back to `Pending` on the next worker run to recover from interrupted processes.

## 4. Provider Idempotency Limitations

- **Resend**: Supports `Idempotency-Key` (`notification_outbox.id`) for 24 hours, preventing duplicate emails if a response drops mid-flight.
- **Meta WhatsApp Cloud API**: Does **not** natively accept caller-supplied idempotency keys on `POST /messages`. If the network drops *after* Meta accepts a message but *before* the server persists `provider_message_id`, retrying could send a duplicate WhatsApp message. Prem Lehanga Studio mitigates this via atomic worker leases and immediate persistence on HTTP 2xx.

## 5. Appointment Isolation & Secret Redaction

- `enqueueAppointmentEvent()` and `enqueueEnquiryEvent()` wrap work in `try/catch`; failures never roll back or block appointment creation, confirmation, rescheduling, or cancellation.
- `redactSecrets()` scrubs all configured env secrets and `Bearer ...` headers before storing any `failure_message` or logging.
