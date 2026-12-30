# Cross-Browser Test Report — Prem Lehanga Studio (Phase 17)

| Engine | Target | Status | Details |
| --- | --- | :---: | --- |
| **Chromium** | Playwright bundled Chromium | **Tested (444 checks)** | `0` overflows, `0` broken images, `0` page errors; full 26/26 E2E suite passed. |
| **Firefox** | `firefox-1555` (expected by `@playwright/test@1.64.1`) | **Unavailable** | Local cache contains `firefox-1572` (revision mismatch); `npx playwright install firefox` needed to run automated Firefox checks. |
| **WebKit** | `webkit-2370` (expected by `@playwright/test@1.64.1`) | **Unavailable** | Local cache contains `webkit-2388` (revision mismatch); `npx playwright install webkit` needed to run automated WebKit checks. |
| **Physical iOS Safari / Android Chrome / Desktop Safari** | Real hardware | **Not tested** | Browser emulation does not replace real device testing for virtual keyboard, dynamic bars, and momentum scroll. |

## CSS Compatibility Safeguards Applied

- `100dvh` paired with preceding `100vh` fallback inside `src/styles/admin.css` (`.adm-shell`, `.adm-sidebar`, `.adm-login-page`).
- `env(safe-area-inset-top, 0px)` / `env(safe-area-inset-bottom, 0px)` added to `.adm-sidebar`, `.adm-toasts`, and `.site-footer`.
- `font-size: 16px` applied to mobile inputs, selects, and textareas (`<= 640px` / `<= 700px`) to prevent iOS Safari focus auto-zoom.
