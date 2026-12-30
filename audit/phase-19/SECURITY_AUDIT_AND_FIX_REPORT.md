# Security Audit & Fix Report — Prem Lehanga Studio (Phase 19)

Scope: Authorized local audit of `src/`, `server/`, `api/`, `vercel.json`, `package.json`, `dist/`, and `data/prem-appointments.sqlite` following OWASP ASVS / API Security guidance. No external/production destructive testing performed.

## 1. Confirmed Findings & Verified Fixes

| ID | Severity | Location | Finding | Fix Applied | Verification |
| --- | :---: | --- | --- | --- | --- |
| `P19-01` | **Critical / High** | `package.json`, `package-lock.json` | `vite@6.4.5` (`GHSA-p4f5-76q4-ffq7` critical dev-server RCE), `react-router`/`react-router-dom@7.18.4` (`GHSA-2rq8-3rm6-2w8f` SSR DoS, `GHSA-qhgm-jj2j-75wj` turbo-stream proto pollution), `semver@6.3.1` (`GHSA-rfgr-cjwv-66j6` ReDoS) | Applied safe non-breaking `npm audit fix` (no `--force`) updating 4 packages | `npm audit`: **`0 vulnerabilities`** (`129` packages audited) |
| `P19-02` | **Medium** | `server/apiHandler.js` | Missing `X-Frame-Options` / `Referrer-Policy` headers on JSON API responses; unguarded `decodeURIComponent()` on dynamic path segments threw `URIError` (HTTP `500` instead of `400`) | Added `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `safeDecode()` returning clean HTTP `400` | Verified in `tests/adminApi.test.mjs` (`%E0%A4%A` → `400`, headers asserted) |
| `P19-03` | **High** | `server/adminService.js` | Product and collection `image` fields accepted arbitrary URL schemes (e.g., `javascript:`, protocol-relative `//`) without validation | Added `isSafeMediaUrl()` permitting only `''`, single-slash `/...`, or `https://...` in `createProduct`, `updateProduct`, `createCollection`, `updateCollection` | Verified in `tests/adminApi.test.mjs` (`javascript:alert(1)` → `400`, `//evil.example/img.png` → `400`) |
| `P19-04` | **Medium** | `vercel.json` | Missing HTTP security response headers (`PLS-010`) | Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security` | Verified in `vercel.json` (effective upon deployment) |
| `P19-05` | **Low–Medium** | `package.json`, `server/adminService.js` | `dev`/`preview` bound to `0.0.0.0` (LAN exposure amplifying dev-server advisories); `updateSettings` did not validate `verifiedEmail` format | Bound `dev`/`preview` to `127.0.0.1`; added `EMAIL_RE` validation on `verifiedEmail` in `updateSettings` | Verified in `tests/adminApi.test.mjs` (`not-an-email` → `400`) |

## 2. Clean Static Checks Confirmed

- **XSS / DOM Injection:** `0` occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, or `new Function`.
- **SQL Injection:** All dynamic queries use parameterized `?` placeholders; the 4 template-interpolated `prepare()` calls only insert hardcoded condition templates or allow-listed column names. Tested `' OR 1=1 --` against `/api/admin/appointments?q=` → `0` rows returned safely.
- **Open Redirects / Unsafe URIs:** `0` occurrences of `window.location =`, `location.href =`, `javascript:`, or `data:text/html`.
- **Auth, RBAC, CSRF, Webhooks, Uploads, CSV:** Verified across Phases 13–15 + 19 unit suites (fail-closed `503`, `scrypt`, hashed `HttpOnly` sessions, `X-Requested-With: PremAdmin`, 4-role RBAC matrix, raw-body HMAC webhooks, replay protection, magic-byte upload checks, formula-safe CSV).

## 3. Documented Remaining Security Prerequisites

- Rate limiting is in-memory per Node process (needs Redis/WAF in distributed serverless deployments).
- `Secure` cookie flag activates automatically when `x-forwarded-proto: https` is set by TLS proxy in production.
- Email password-reset / MFA not yet implemented (owner recovery via CLI/DB access).
- Content-Security-Policy (`CSP`) header should be finalized and tested against production hosting domains / external providers before public launch.
