# 07 — Database Integrity Certification — Prem Lehanga Studio (Phase 20)

- **Database:** SQLite (`better-sqlite3`, WAL mode, `foreign_keys = ON`, `busy_timeout = 5000`).
- **Migrations Verified:** `[1, 2, 3, 4]`.
- **`PRAGMA integrity_check`:** **`ok`**.
- **`PRAGMA foreign_key_check`:** **`0` violations**.
- **Indexes:** `13` custom indexes verified; `0` orphan products.
- **Online Backup & Restore:** `src.backup()` verified read-only (`integrity_check: ok`, `products: 5`).
- **Production Blocker:** Vercel serverless `/tmp/prem-appointments.sqlite` is ephemeral across invocations/cold starts. Migrate to **managed Postgres / Turso / Supabase** before public launch.
