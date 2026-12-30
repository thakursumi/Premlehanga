# 16 — Automated Test Results — Prem Lehanga Studio (Phase 19)

| Suite / Command | Passed | Failed | Skipped | Duration / Notes |
| --- | :---: | :---: | :---: | --- |
| `npm run test:unit` (8 test files, incl. mocked provider & concurrency tests) | **40** | 0 | 0 | `1,265.6ms` (run **after** `P19-06` & `P19-07` fixes) |
| `npm run test:e2e` (Playwright Chromium full suite) | **26** | 0 | 0 | `1.4m` (run **after** `P19-01`–`P19-05` fixes; prior to backend-only `P19-06`/`P19-07`) |
| `npm run build` (`vite@6.4.6`) | **Pass** | 0 | 0 | `2.58s` (run **after** all fixes) |
| `npm audit` | **0 vulns** | 0 | 0 | `129` packages audited |
| SQLite online `backup()` + restore `integrity_check` | **Pass** | 0 | 0 | `integrity_check: ok`, `products: 5` |
| Responsive Matrix (Phase 17 Chromium) | **444 checks** | 0 overflows | 0 | `320px–3440px`, `0` broken images |
| Firefox / WebKit Playwright suites | — | — | **Blocked** | Cache revision mismatch (`1572`/`2388` vs `1555`/`2370`) |

**Total Automated Unit + E2E Tests Executed:** **`66` passed, `0` failed, `0` skipped** (plus `444` responsive checks; Firefox/WebKit blocked by cache mismatch).
