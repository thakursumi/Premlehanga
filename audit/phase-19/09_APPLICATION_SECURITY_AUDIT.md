# 09 — Application Security Audit — Prem Lehanga Studio (Phase 19)

See detailed table in [SECURITY_AUDIT_AND_FIX_REPORT.md](./SECURITY_AUDIT_AND_FIX_REPORT.md). Summary:

- Fixed **`P19-01`** (`npm audit` 4 CVEs → `0`), **`P19-02`** (API security headers + `safeDecode` returning `400` on malformed `%` encoding), **`P19-03`** (`isSafeMediaUrl` blocking `javascript:` / `//`), **`P19-04`** (`vercel.json` security headers), **`P19-05`** (`127.0.0.1` dev bind + `verifiedEmail` validation), **`P19-06`** (fixed premature `req.destroy()` dropping HTTP `413` response body), and **`P19-07`** (validated `followUpDate` ISO calendar date on enquiries).
- Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, SQL string interpolation of user data, or open redirects found.
- Webhooks use raw-body HMAC-SHA256 + replay tolerance + deduplication + monotonic status precedence.
- Uploads enforce `5 MiB` cap, magic-byte MIME detection, UUID disk filenames, `nosniff`, and delete protection (`409`).
- CSV exports neutralize formula injection (`=`, `+`, `-`, `@`).
