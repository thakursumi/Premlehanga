# Admin Setup Guide — Prem Lehanga Studio (Phase 14)

## 1. Prerequisites

- Node.js `v20+` (verified on `v20.20.2`).
- Installed dependencies (`npm install`).
- No hardcoded admin accounts or default passwords ship with this repository. Until at least one admin user is provisioned (or `APPOINTMENT_ADMIN_TOKEN` is set with `>= 24` characters), all `/api/admin/*` endpoints fail closed with **HTTP 503**.

## 2. Provision the First Owner Account

Use the CLI provisioning script. Pass the password through `ADMIN_INIT_PASSWORD` so it does not remain in shell history:

```bash
export ADMIN_INIT_EMAIL="owner@your-studio-domain.com"
export ADMIN_INIT_NAME="Studio Owner"
export ADMIN_INIT_PASSWORD="<strong-password-at-least-10-chars>"
npm run admin:create -- --role owner
unset ADMIN_INIT_PASSWORD
```

Alternatively pass explicit flags (avoid storing passwords in scripts or commits):

```bash
node server/createAdmin.js --email owner@your-studio-domain.com --name "Studio Owner" --role owner --password "<strong-password>"
```

Provisioning rules enforced by `server/createAdmin.js`:
- Valid email required; duplicate emails rejected.
- Role must be one of `owner`, `studio_manager`, `catalogue_manager`, `viewer`.
- Password must be at least 10 characters; stored exclusively as salted `scrypt:<salt>:<hex>`.
- Logs an `admin.provision` event in `audit_logs` without recording the password.

## 3. Running Locally

1. Start the API server (auto-runs Migration v1 & v2 and seeds the initial catalogue if empty):
   ```bash
   npm run api
   ```
   Listens on `http://127.0.0.1:3001` (configurable via `PORT`, `APPOINTMENTS_DB_PATH`, `STUDIO_TIMEZONE`).

2. Start the frontend dev server (proxies `/api/*` → `http://127.0.0.1:3001`):
   ```bash
   npm run dev
   ```
   Open `http://127.0.0.1:5173/admin/login`.

3. Or preview the production build (with `/api/*` proxy configured in `vite.config.js`):
   ```bash
   npm run build
   npx vite preview --host 127.0.0.1 --port 4198 --strictPort
   ```
   Open `http://127.0.0.1:4198/admin/login`.

## 4. Environment Variables (Reference Only — Never Commit Secrets)

- `APPOINTMENTS_DB_PATH` — Override SQLite file location (default `data/prem-appointments.sqlite`).
- `APPOINTMENT_ADMIN_TOKEN` — Optional Bearer token (`>= 24` chars) for headless/CI automation; maps to `owner` role.
- `STUDIO_TIMEZONE` — Default IANA timezone (default `Asia/Kolkata`).
- `ALLOWED_ORIGIN` — Comma-separated CORS origin allow-list when API is hosted cross-origin.

## 5. Production Cutover Checklist

- Provision managed SQL/Postgres or Turso DB and port `server/db.js` queries.
- Connect object storage (S3 / R2 / Supabase Storage) for `media_assets`.
- Terminate TLS in front of the API so session cookies automatically include the `Secure` flag (`x-forwarded-proto: https`).
- Configure WhatsApp/Email notification providers before promising automated booking messages.
- Review `src/admin/pages/AvailabilityPage.jsx` and enable `isLiveSlotsConfigured` only after real studio hours and capacity are confirmed.
