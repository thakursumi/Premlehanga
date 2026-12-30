# Phase 17 Fix Changelog — Prem Lehanga Studio

## Source Files Modified

1. **`src/styles.css`**
   - `.world-section__stamp small`: `10px` → `11px`
   - `.wordmark__text > small` (`<= 1024px`): `9px` → `11px` (`letter-spacing: 0.12em`)
   - `.wordmark__text > small` (`<= 420px`): `8.5px` → `11px` (`letter-spacing: 0.08em`), `.site-header__inner` side padding `10px` → `8px`
   - `.concept-ribbon` (`<= 700px`): `10px` → `11px` (`letter-spacing: 0.08em`)
   - `.sort-control select` (`<= 700px`): set `font-size: 16px` (prevents iOS focus auto-zoom)
   - `.site-footer`: added `env(safe-area-inset-bottom, 0px)` bottom padding
2. **`src/styles/header.css`**
   - `.wordmark--drawer .wordmark__text > small`: `9px` → `11px`
3. **`src/styles/admin.css`**
   - Added `100dvh` (paired with `100vh` fallback) to `.adm-shell`, `.adm-sidebar`, `.adm-login-page`
   - Added `env(safe-area-inset-top/bottom)` padding to `.adm-sidebar` and `.adm-toasts`
   - Raised `.adm-sidebar__brand-text small`, `.adm-nav-group__label`, `.adm-user-chip__role`, and `.adm-cal-pill` (desktop & mobile) from `9px–10px` → `11px`
   - Added `@media (max-width: 640px)` setting `.adm-input`, `.adm-select`, `.adm-textarea` to `font-size: 16px` and stretching `.adm-toasts` cleanly edge-to-edge
4. **`src/admin/pages/AdminLoginPage.jsx`**
   - Raised `"Studio Admin Console"` inline subtitle from `10px` → `11px`
