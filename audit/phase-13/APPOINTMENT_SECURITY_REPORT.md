# Phase 13 — Appointment Security & Privacy Report

## Protections Implemented
- **Server-side strict validation (`server/validation.js`):** Re-validates all fields (name length/whitespace, international phone format rejecting alphabetical strings, optional email, calendar/past dates, advance window, `timeSlot` rules, catalogue slugs, note max `1,000` chars, body max `64 KiB`).
- **SQL injection immunity:** 100% parameterized prepared statements (`better-sqlite3`).
- **Secure customer lookup:** Short booking references alone return **`400`**. Lookup, reschedule, and cancel require either the exact normalized phone number or the CSPRNG 24-byte `lookupToken` (stored strictly as a SHA-256 hash and compared via `crypto.timingSafeEqual`). Mismatches return generic `404` to avoid enumeration.
- **Masked responses:** Public responses expose `phoneMasked` (`+91 ••••••1223`) and `hasEmail` rather than raw email/internal UUIDs.
- **Fail-closed admin authorization:** `/api/admin/*` returns `503` when `APPOINTMENT_ADMIN_TOKEN` is unset/`<24` chars and `401` on missing/wrong tokens (timing-safe compare). No temporary hardcoded admin password exists.
- **Rate limiting:** In-memory sliding buckets protect submit (`25/15m`), lookup/cancel/reschedule (`40/15m`) returning `429` + `Retry-After`.
- **Safe headers & CORS:** `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, strict opt-in `ALLOWED_ORIGIN` CORS allow-list.
- **Privacy-safe logging:** Unexpected errors log error code/name only — never customer names, phones, emails, or notes.
- **Marketing consent:** Unchecked by default (`marketingConsent: false`).
- **No secrets in frontend bundle:** Zero database paths, keys, or admin tokens imported into `src/`.

## Production Security Hardening Still Pending
- Distributed rate limiter (Redis/Upstash/Vercel KV) for multi-instance serverless deployments.
- Session/SSO/RBAC authentication for Phase 14 admin UI instead of single static bearer token.
- Security headers (`CSP`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) on Vercel static host (`PLS-010`).
