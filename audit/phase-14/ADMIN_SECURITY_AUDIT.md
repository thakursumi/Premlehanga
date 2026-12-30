# Admin Security Audit — Prem Lehanga Studio (Phase 14)

## 1. Controls Implemented & Verified

| Security Domain | Control | Implementation |
| --- | --- | --- |
| Password Storage | Salted `scrypt` (64-byte derived key, 16-byte random salt) + `crypto.timingSafeEqual` | `server/adminSecurity.js` |
| Credential Hygiene | Zero hardcoded admin accounts, zero default passwords, fail-closed HTTP 503 before provisioning | `server/apiHandler.js`, `server/createAdmin.js` |
| Session Management | 256-bit random opaque tokens stored SHA-256 hashed in SQLite; 12h expiry; revoked on logout & user deactivation | `server/adminService.js` |
| Cookie Flags | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=43200`, `Secure` when `x-forwarded-proto: https` | `server/apiHandler.js` |
| CSRF Protection | Cookie-authenticated mutations require `X-Requested-With: PremAdmin` (returns HTTP 403 otherwise) | `server/apiHandler.js` |
| Authorization (RBAC) | Backend-enforced `hasPermission()` matrix across 4 roles; least privilege by default; denied events logged | `server/adminSecurity.js`, `server/apiHandler.js` |
| Brute-Force Mitigation | In-memory IP rate limiter on login (`15 / 15 min`), public submit (`25`), lookup/cancel/reschedule (`40`) | `server/security.js`, `server/apiHandler.js` |
| File Upload Safety | Magic-byte MIME verification (JPEG/PNG/GIF/WebP), `5 MiB` cap, UUID disk filenames, `path.basename`, `nosniff`, delete protection (`409`) | `server/adminSecurity.js`, `server/adminService.js` |
| CSV Injection Defense | Cells matching `^[=+\-@\t\r]` prefixed with `'` before RFC 4180 quoting | `server/adminSecurity.js` |
| Secret Isolation | `password_hash` and `APPOINTMENT_ADMIN_TOKEN` never returned in API responses, audit logs, or client bundles | `server/adminService.js` |
| Owner Lockout Guard | Last active `owner` cannot be deactivated or demoted (`409`) | `server/adminService.js` |
| Data Privacy | Customer phone numbers masked in public receipts and admin customer list view; `internal_note` excluded from public lookup | `server/bookingService.js`, `src/admin/pages/CustomersPage.jsx` |

## 2. Documented Security Limitations & Pre-Launch Prerequisites

1. **In-memory rate limiting**: Resets on process restart and does not coordinate across serverless instances. Use Upstash Redis / WAF rate limiting in production.
2. **Local HTTPS**: Local dev/preview uses HTTP without `Secure`; TLS proxy in production must forward `x-forwarded-proto: https` so `Secure` is always set.
3. **No MFA / Password Reset Email Yet**: Owner recovery requires CLI/database access until email provider integration and password reset tokens are configured.
4. **Vercel Security Headers (`PLS-010`)**: Response security headers (`CSP`, `HSTS`, `X-Frame-Options`, `Referrer-Policy`) are deferred to the deployment hardening phase (no public deploy performed).
5. **Audit Log Tamper-Resistance**: `audit_logs` is append-only through the API (no edit/delete endpoints), though direct SQLite file admins retain disk access.
6. **Inherited Advisory Items**: `PLS-001` (`vite@6.4.5` dev server advisory), `PLS-004` (`react-router` SSR advisory — app is client-side SPA), `PLS-029` (`semver`).
