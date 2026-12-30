# 15 — Bug Fix Changelog — Prem Lehanga Studio (Phase 19)

1. **`package.json` & `package-lock.json`:** Safe non-breaking `npm audit fix` (`vite@6.4.6`, `react-router-dom@7.18.5`, `semver`); bound `dev`/`preview` to `127.0.0.1`; added `tests/phase19Contracts.test.mjs` to `test:unit`.
2. **`vercel.json`:** Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
3. **`server/apiHandler.js`:** Added `X-Frame-Options: DENY` & `Referrer-Policy` to `sendJson()`; added `safeDecode()` (`400` on malformed percent-encoding); fixed `readRawBody()` oversized payload handling to drain safely and flush HTTP `413` instead of resetting TCP socket.
4. **`server/adminService.js`:** Added `isSafeMediaUrl()` on product/collection create & update; added `EMAIL_RE` validation on `verifiedEmail`; added `isValidIsoDate()` validation on enquiry `followUpDate` (create & update).
5. **`tests/adminApi.test.mjs` & `tests/phase19Contracts.test.mjs`:** Added permanent regression assertions for all 7 Phase 19 fixes (`40/40` passing).
