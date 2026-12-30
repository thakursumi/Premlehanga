# 08 — Authentication Security Report — Prem Lehanga Studio (Phase 19)

- **Password Hashing:** Salted `scrypt` (16-byte random salt, 64-byte key) verified via `crypto.timingSafeEqual`.
- **Fail-Closed Provisioning:** Returns HTTP `503` when `admin_users` is empty and `APPOINTMENT_ADMIN_TOKEN` is unset. No default or hardcoded credentials exist.
- **Session Storage:** 256-bit random opaque tokens stored SHA-256 hashed in `admin_sessions` with 12h expiry; `HttpOnly; SameSite=Lax; Path=/` (`Secure` on `x-forwarded-proto: https`).
- **Lifecycle Tested (`tests/phase19Contracts.test.mjs`):** Incorrect password → `401`; expired session → `401`; deactivated user login → `401`; deactivation immediately purges all active sessions (`401` on prior cookie); logout deletes hashed session row (`401` on reuse).
- **Brute-Force & CSRF:** Login rate-limited (`15 / 15 min` per IP, in-memory); cookie mutations require `X-Requested-With: PremAdmin` (`403` if omitted).
