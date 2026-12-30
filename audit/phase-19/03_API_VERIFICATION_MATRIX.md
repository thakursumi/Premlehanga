# 03 — API Verification Matrix — Prem Lehanga Studio (Phase 19)

**Total Endpoints Mapped:** `35` HTTP method+path routes in `server/apiHandler.js`.

| Endpoint | Methods | Auth / Permission | Negative Tests Verified |
| --- | --- | --- | --- |
| `/api/health` | `GET` | Public | `DELETE` → `404` |
| `/api/public/catalog` | `GET` | Public | `POST` → `404`; omits draft products/unpublished collections |
| `/api/media/:filename` | `GET` | Public (basename-safe) | Non-existent → `404`; `nosniff` header |
| `/api/availability` | `GET` | Public | Unconfigured returns `isLiveSlotsConfigured: false` |
| `/api/appointments` | `POST` | Public (rate-limited) | Whitespace/bad phone/email/past date/unknown SKU → `400`; bad JSON → `400`; `>64 KiB` → `413`; rate limit → `429`; slot full → `409` |
| `/api/appointments/{lookup,cancel,reschedule}` | `POST` | Ref + token/phone | Ref-only → `400`; wrong phone → `404`; terminal transition → `409` |
| `/api/webhooks/whatsapp` | `GET`, `POST` | Token / HMAC-SHA256 | Bad token/signature → `403`; duplicate/out-of-order ignored |
| `/api/webhooks/resend` | `POST` | Svix HMAC + 5m window | Replay `-600s` → `401` |
| `/api/jobs/notifications/process` | `POST` | `CRON_SECRET` Bearer | Unset → `503`; wrong → `401`; valid → `200` |
| `/api/admin/auth/{login,logout,me}` | `POST`, `GET` | Rate-limited / Session | Wrong pass/disabled/expired → `401`; unset system → `503` |
| `/api/admin/dashboard`, `/appointments*`, `/availability`, `/enquiries*`, `/customers`, `/products*`, `/collections*`, `/media*`, `/content*`, `/settings`, `/users*`, `/audit-logs`, `/notifications*`, `/exports/*.csv` | `GET/POST/PATCH/DELETE` | Session/Bearer + RBAC + CSRF `X-Requested-With: PremAdmin` | Missing CSRF → `403`; unauthorized role → `403`; `javascript:`/`//` image URL → `400`; `%E0%A4%A` → `400`; SQLi `' OR 1=1 --` → `0` rows; invalid `followUpDate`/`verifiedEmail` → `400`; last owner deactivate → `409`; referenced media delete → `409` |
