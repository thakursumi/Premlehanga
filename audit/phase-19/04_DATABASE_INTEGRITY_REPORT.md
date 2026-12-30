# 04 — Database Integrity Report — Prem Lehanga Studio (Phase 19)

- **Engine:** `better-sqlite3` (`WAL` mode, `foreign_keys = ON`, `busy_timeout = 5000`).
- **Migrations Applied:** `[1, 2, 3, 4]` on `data/prem-appointments.sqlite` (`18` tables total incl. `sqlite_sequence`).
- **`PRAGMA integrity_check`:** **`ok`**.
- **`PRAGMA foreign_key_check`:** **`[]` (0 violations)**.
- **Orphaned Products:** **`0`**.
- **Custom Indexes:** **`13`** verified across sessions, appointments, history, enquiries, notifications, outbox, products, audit logs, and webhooks.
- **Online Backup & Restore:** `src.backup()` → read-only open → `integrity_check: ok`, `products: 5`, temp file deleted.
- **Final Clean Row Counts:** `collections: 4`, `products: 5`, `appointments: 0`, `enquiries: 0`, `media: 0`, `outbox: 0`, `webhooks: 0`, `admins: 0`, `sessions: 0`, `auditLogs: 0`.
