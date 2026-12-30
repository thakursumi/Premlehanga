# 05 — Appointment System Certification — Prem Lehanga Studio (Phase 20)

- **Status:** **Operational (Single-Node / Local SQLite)** · **Migration Required for Vercel Serverless**.
- **Verified Features:**
  - Client + server strict validation (rejects whitespace, alphabetical phone, invalid email, past dates, >60-day dates, unknown products/collections, unsolicited slots).
  - Atomic `BEGIN IMMEDIATE` transactions protecting idempotency keys (`3×` race → `[200, 200, 201]`, `1` row) and slot capacity (`2×` race on capacity `1` → `[201, 409 SLOT_FULL]`).
  - Unique `PLS-YYYYMMDD-XXXXXX` booking reference + SHA-256-hashed private lookup token.
  - Strict `Pending` default status (never auto-confirmed); preferred-date mode active (`is_live_slots_configured = 0`) until studio confirms hours.
  - Verified secure lookup, reschedule, cancel, and admin status machine (`Pending`, `Confirmed`, `Rescheduled`, `Cancelled`, `Completed`, `No Show`) with history timeline & private internal notes.
