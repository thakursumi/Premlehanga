# 14 — Database Backup and Recovery Guide — Prem Lehanga Studio (Phase 20)

## Current Architecture (Local / Single-Node SQLite)

- **Database file:** `data/prem-appointments.sqlite` (WAL mode, foreign keys enforced, `schema_migrations = [1, 2, 3, 4]`, `13` custom indexes).
- **Uploaded media directory:** `data/uploads/` (magic-byte validated image files referenced by `media_assets`).
- **Online backup verification:** Tested in Phase 19 using SQLite's non-blocking online `backup()` API (`PRAGMA integrity_check = ok`, `0` foreign-key errors, restored row count `products: 5`).

## Local / Single-Node Backup Procedure

1. **Consistent Live Snapshot (safe during WAL writes):**
   ```bash
   node -e "import('better-sqlite3').then(async ({ default: DB }) => { const db = new DB('data/prem-appointments.sqlite', { readonly: true }); await db.backup('backups/prem-' + new Date().toISOString().replace(/[:.]/g,'-') + '.sqlite'); db.close(); })"
   ```
   *Never `cp` a live `.sqlite` file without `-wal`/`-shm` or online `backup()`.*
2. **Archive Uploaded Media:** Copy `data/uploads/` alongside the `.sqlite` snapshot (e.g., `tar -czf backups/uploads-<timestamp>.tar.gz data/uploads/`).
3. **Verify Every Backup:** Open the snapshot read-only and confirm:
   - `PRAGMA integrity_check` returns `ok`.
   - `PRAGMA foreign_key_check` returns `0` rows.
   - `schema_migrations` matches `[1, 2, 3, 4]`.
   - Row counts match expectations (`collections`, `products`, `appointments`, `enquiries`, `admin_users`, `notification_outbox`).
4. **Retention & Security:** Store encrypted backups off-host (not inside public `dist/` or `public/`). Recommended schedule: daily automated backups (30-day retention) + weekly snapshots (90-day retention) + mandatory pre-migration snapshot.

## Recovery Procedure (Local / Single-Node)

1. Stop the API process so no new writes occur.
2. Preserve the current damaged file (`mv data/prem-appointments.sqlite data/prem-appointments.sqlite.broken`). Remove stale `-wal` and `-shm` files only after preserving them alongside the broken file.
3. Restore the latest verified `.sqlite` snapshot to `data/prem-appointments.sqlite` and extract the matching `data/uploads/` archive.
4. Run `PRAGMA integrity_check` and `PRAGMA foreign_key_check`.
5. Restart `node server/index.js` and verify `GET /api/health` (`200`), `GET /api/public/catalog` (`200`), and `/admin/appointments` row counts.

## Production Serverless Target (Postgres / Turso)

Once migrated (`EXT-01`):
- Enable managed **Point-in-Time Recovery (PITR)** and daily encrypted snapshots (minimum 7–30 days).
- Enable bucket **object versioning** + cross-region backup lifecycle rules on S3/R2 for uploaded studio imagery.
- Rehearse one full restore into an **isolated staging database** prior to go-live and quarterly thereafter.

## Schema Migration Safety Rules

- `server/db.js` runs additive, version-tracked migrations (`[1, 2, 3, 4]`). **Do not drop columns or tables containing live appointments/audit logs during rollbacks.**
- Always snapshot before adding Migration v5+. If a migration fails mid-run, restore the pre-migration snapshot and redeploy the previous compatible application build.
