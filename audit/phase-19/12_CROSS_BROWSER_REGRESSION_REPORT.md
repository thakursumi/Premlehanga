# 12 — Cross-Browser Regression Report — Prem Lehanga Studio (Phase 19)

- **Chromium (Playwright bundled):** **Tested & Passed** — Phase 17 `444/444` checks (`320px–3440px`, `0` overflows, `0` broken images, `0` page errors) + Phase 19 **`26/26` E2E tests** passed prior to the two backend-only patches (`P19-06` and `P19-07`, which did not alter UI/CSS/DOM).
- **Firefox & WebKit:** **Unavailable** due to local Playwright cache revision mismatch (`firefox-1572`/`webkit-2388` installed vs `firefox-1555`/`webkit-2370` required by `@playwright/test@1.64.1`).
- **Physical Hardware (iOS Safari, Android Chrome, Desktop Safari/Firefox):** **Not tested**; emulation does not certify physical-device behavior.
