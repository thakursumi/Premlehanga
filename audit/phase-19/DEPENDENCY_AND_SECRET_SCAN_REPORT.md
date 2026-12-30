# Dependency & Secret Scan Report — Prem Lehanga Studio (Phase 19)

## 1. Dependency Vulnerability Audit (`npm audit`)

- **Before Phase 19:** `4` vulnerabilities (`1` critical `vite`, `2` high `react-router`/`react-router-dom`, `1` moderate `semver`).
- **Action:** Executed non-breaking `npm audit fix` (no `--force`). `4` packages updated cleanly in `2s`.
- **After Phase 19:** **`0 vulnerabilities`** across `129` audited packages.
- Note: `eslint` / TypeScript type-check scripts are still absent (`PLS-035`); Vite `>500 kB` chunk warning remains informational (`192.55 kB` gzip for public JS; `AdminApp` lazy-loaded at `23.87 kB` gzip).

## 2. Secret & Configuration Scan

Scanned `src/`, `server/`, `api/`, `.env.example`, `vercel.json`, `audit/`, and `dist/`:

- **Real API keys / tokens / private keys / hardcoded passwords:** **`0` found**.
- **`VITE_*` / `process.env` references in `src/`:** **`0` found**.
- **`dist/` bundle matches on env-var *names*:** Only two plain-text UI label strings in `AdminApp-*.js` (`"Scheduled Worker (CRON_SECRET)"` and `"Configured (APPOINTMENT_ADMIN_TOKEN)"`). Zero secret values bundled.
- **Git repository:** None initialized in this workspace, so no Git history was available to scan.
