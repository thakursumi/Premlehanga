# 14 — Complete Issue Register — Prem Lehanga Studio (Phase 19)

| ID | Severity | Component / File | Expected | Actual (Before) | Root Cause | Fix & Regression Test | Status |
| --- | :---: | --- | --- | --- | --- | --- | :---: |
| `P19-01` | **P0/P1** (CVE) | `package.json` / `package-lock.json` | 0 known npm advisories | 1 critical (`vite@6.4.5`), 2 high (`react-router*`), 1 moderate (`semver`) | Outdated patch versions | Safe `npm audit fix` (no `--force`) → `0 vulnerabilities` | **Fixed** |
| `P19-02` | **P2** | `server/apiHandler.js` | API security headers; malformed `%` encoding → `400` | Missing `X-Frame-Options`/`Referrer-Policy`; `decodeURIComponent` threw `500` | Missing headers & unguarded decode | Added headers + `safeDecode()`; tested in `adminApi.test.mjs` | **Fixed** |
| `P19-03` | **P1** | `server/adminService.js` | Reject unsafe URI schemes on product/collection images | `javascript:` / `//` accepted | No URL scheme validator | Added `isSafeMediaUrl()`; tested in `adminApi.test.mjs` | **Fixed** |
| `P19-04` | **P2** | `vercel.json` | Standard HTTP security response headers (`PLS-010`) | No `headers` block | Omitted during initial setup | Added `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`, `HSTS` | **Fixed** |
| `P19-05` | **P2** | `package.json`, `server/adminService.js` | Local-only dev bind; valid `verifiedEmail` | `0.0.0.0` bind; unvalidated email in `updateSettings` | Dev flags & missing regex | Bound `127.0.0.1`; added `EMAIL_RE` check; tested in `adminApi.test.mjs` | **Fixed** |
| `P19-06` | **P1** | `server/apiHandler.js` (`readRawBody`) | Return HTTP `413` JSON on `> 64 KiB` body | Socket reset (`UND_ERR_SOCKET`) before flushing `413` | `req.destroy()` called synchronously | Drain with `tooLarge` flag & reject on `end`; verified in `phase19Contracts.test.mjs` | **Fixed** |
| `P19-07` | **P2** | `server/adminService.js` (`enquiries`) | Reject invalid `followUpDate` with `400` | `"not-a-date"` persisted with `200` | Missing `isValidIsoDate` check | Validated in `createEnquiry` & `updateEnquiry`; verified in `phase19Contracts.test.mjs` | **Fixed** |
