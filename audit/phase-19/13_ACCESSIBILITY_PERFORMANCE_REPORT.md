# 13 — Accessibility & Performance Report — Prem Lehanga Studio (Phase 19)

- **Mobile Typography & Zoom Protection:** All mobile form controls (`<= 480px`/`<= 640px`) render at **`>= 16px`** (zero iOS focus auto-zoom); all admin labels and mobile public notices render at **`>= 11px`**.
- **Focus, Keyboard & Motion:** Focus traps & Escape restoration verified via Playwright E2E (`Lightbox`, `QuickViewDialog`, `SearchOverlay`, `MobileNavDrawer`, `VideoTheaterModal`); `prefers-reduced-motion: reduce` preserved; `100dvh` + `env(safe-area-inset-*)` applied.
- **Performance Observations (Actual Build Sizes):** Public CSS `27.48 kB` gzip; Public JS `192.55 kB` gzip; lazy Admin CSS `3.50 kB` gzip; lazy Admin JS `23.87 kB` gzip. Videos remain `preload="none"` (`0` initial `.mp4` downloads).
- **Not Executed:** Automated **Lighthouse** audit, field **Core Web Vitals**, and physical **VoiceOver / TalkBack** screen-reader runs were not performed in this environment.
