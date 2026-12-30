# 12 — Production Environment Checklist — Prem Lehanga Studio (Phase 20)

Source of truth: [.env.example](file:///Users/sumitthakur/Desktop/OOPs%20we%20did%20it/Prem%20Lehanga/.env.example). **Never commit real credentials, tokens, or `.env` files to source control.** All variables below are **server-private** (no `VITE_` prefix is used or exposed in the client bundle).

## A. Core Server, Database & Auth

| Variable | Classification | Scope | Format / Validation | Current Local Status |
| --- | --- | --- | --- | :---: |
| `APPOINTMENTS_DB_PATH` | Required *(local/single-node)* | Server-private | File path (default `data/prem-appointments.sqlite`). **Replace with managed DB URL in serverless prod.** | Default local file |
| `API_HOST` | Optional *(local)* | Server-private | Bind address (default `127.0.0.1`). | `127.0.0.1` |
| `API_PORT` | Optional *(local)* | Server-private | Port integer (default `3001`). | `3001` |
| `ALLOWED_ORIGIN` | **Required in prod** | Server-private | Exact HTTPS origin (e.g., `https://premlehanga.vercel.app`). Blank skips CORS allowlist for same-origin proxy. | Blank |
| `STUDIO_TIMEZONE` | Optional | Server-private | IANA timezone (default `Asia/Kolkata`). | `Asia/Kolkata` |
| `APPOINTMENT_ADMIN_TOKEN` | Optional | Server-private | Random bearer token `>= 24` chars for headless/CI admin API only. Leave blank when using DB admin logins strictly. | Blank |
| `CRON_SECRET` | **Required in prod** | Server-private | Strong random secret `>= 24` chars authorizing `POST /api/jobs/notifications/process`. Blank keeps endpoint closed (`503`). | Blank |

## B. Email Provider — Resend

| Variable | Classification | Scope | Validation / Prerequisite | Current Status |
| --- | --- | --- | --- | :---: |
| `RESEND_API_KEY` | **Required for email** | Server-private | Resend API key; requires verified sending domain (`SPF`/`DKIM`/`DMARC`). | Unset |
| `RESEND_FROM_EMAIL` | **Required for email** | Server-private | Sender on verified domain (e.g., `studio@yourdomain.tld`). | Unset |
| `RESEND_WEBHOOK_SECRET` | **Required for webhooks** | Server-private | Svix signing secret from Resend webhook config (5-min replay check). | Unset |
| `STUDIO_NOTIFY_EMAIL` | Optional *(recommended)* | Server-private | Authorized studio inbox for new appointment/enquiry alerts (also editable in `/admin/notifications` by Owner). | Unset |

## C. WhatsApp Business Cloud API (Meta)

| Variable | Classification | Scope | Validation / Prerequisite | Current Status |
| --- | --- | --- | --- | :---: |
| `WHATSAPP_GRAPH_API_VERSION` | Optional | Server-private | Default `v21.0`. | `v21.0` |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | **Required for WA** | Server-private | Meta WABA ID. | Unset |
| `WHATSAPP_PHONE_NUMBER_ID` | **Required for WA** | Server-private | Authorized Meta Phone Number ID. | Unset |
| `WHATSAPP_ACCESS_TOKEN` | **Required for WA** | Server-private | Permanent System User access token (`whatsapp_business_messaging`). | Unset |
| `WHATSAPP_APP_SECRET` | **Required for webhooks** | Server-private | Used to verify `X-Hub-Signature-256` HMAC-SHA256. | Unset |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | **Required for webhooks** | Server-private | Random token matching Meta webhook subscription challenge (`GET`). | Unset |
| `WHATSAPP_TEMPLATE_LANGUAGE` | Optional | Server-private | Template locale (default `en`). | `en` |
| `WHATSAPP_TEMPLATE_REQUEST_RECEIVED` | Conditional | Server-private | Approved Meta template name; blank marks channel `Skipped`. | Unset |
| `WHATSAPP_TEMPLATE_CONFIRMED` | Conditional | Server-private | Approved Meta template name. | Unset |
| `WHATSAPP_TEMPLATE_RESCHEDULED` | Conditional | Server-private | Approved Meta template name. | Unset |
| `WHATSAPP_TEMPLATE_CANCELLED` | Conditional | Server-private | Approved Meta template name. | Unset |
| `WHATSAPP_TEMPLATE_REMINDER` | Conditional | Server-private | Approved Meta template name. | Unset |
| `WHATSAPP_TEMPLATE_STUDIO_APPOINTMENT` | Conditional | Server-private | Approved Meta template name. | Unset |
| `WHATSAPP_TEMPLATE_STUDIO_ENQUIRY` | Conditional | Server-private | Approved Meta template name. | Unset |
| `WHATSAPP_TEMPLATE_ENQUIRY_ACK` | Conditional | Server-private | Approved Meta template name. | Unset |
| `WHATSAPP_ENQUIRY_NUMBER` | Optional *(public CTA)* | Server-private | Verified E.164 digits (`91XXXXXXXXXX`). Click-to-chat UI stays hidden when blank. | Unset |

## D. Planned Serverless Additions (Not Yet Implemented in Code)

To eliminate `EXT-01` and `EXT-02` before commercial launch, add and wire:
- Managed database connection variable (e.g., `DATABASE_URL` or `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`).
- Object storage credentials for uploaded media (e.g., Cloudflare R2 / S3 / Supabase Storage bucket + keys).
- Distributed rate-limiter credentials (e.g., Upstash Redis REST URL/token) or Vercel WAF rules.
