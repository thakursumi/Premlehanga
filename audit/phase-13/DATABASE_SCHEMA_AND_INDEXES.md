# Phase 13 — Database Schema & Indexes

Engine: **SQLite 3** via `better-sqlite3` (`13.2.0`), `journal_mode = WAL`, `foreign_keys = ON`, `busy_timeout = 5000`.  
Local path: `data/prem-appointments.sqlite` (gitignored).  
Migrations table: `schema_migrations (version PRIMARY KEY, applied_at)`.

## Tables (`Migration v1`)

### 1. `availability_config` (single-row config, `id = 1`)
- `is_live_slots_configured` (`0` default until studio confirms real hours)
- `timezone` (`'Asia/Kolkata'` configurable assumption)
- `working_days_json`, `open_time`, `close_time`
- `slot_interval_minutes` (`15–240`), `duration_minutes` (`15–240`), `slot_capacity` (`1–20`), `buffer_minutes` (`0–120`)
- `advance_window_days` (`1–365`), `min_notice_hours` (`0–720`)
- `pending_reserves_capacity` (`1` default — configurable)
- `blocked_dates_json`, `holidays_json`, `updated_at`

### 2. `appointments`
- `id` (`TEXT PRIMARY KEY` UUID v4 — internal only, never exposed publicly)
- `booking_reference` (`TEXT UNIQUE` — `PLS-YYYYMMDD-XXXXXX`)
- `lookup_token_hash` (`TEXT NOT NULL` — SHA-256 hash of 24-byte CSPRNG lookup token)
- `idempotency_key` (`TEXT UNIQUE` — prevents duplicate retries/double-clicks)
- `customer_name`, `phone_raw`, `phone_normalized`, `email` (nullable)
- `preferred_date` (`YYYY-MM-DD`), `time_slot` (nullable), `timezone`
- `occasion`, `collection_slug`, `collection_title`, `product_slugs_json`
- `customer_note` (nullable), `marketing_consent` (`0/1`, default `0`)
- `status` (`CHECK IN ('Pending','Confirmed','Rescheduled','Cancelled','Completed','No Show')`)
- `cancellation_reason`, `created_at`, `updated_at`

**Indexes:**
- `idx_appointments_date_slot (preferred_date, time_slot, status)`
- `idx_appointments_status (status, created_at DESC)`
- `idx_appointments_phone (phone_normalized)`

### 3. `appointment_status_history`
- `id`, `appointment_id` (FK → `appointments.id ON DELETE CASCADE`), `previous_status`, `new_status`, `actor` (`customer_web` | `admin`), `reason`, `created_at`
- Index: `idx_history_appointment (appointment_id, created_at)`

### 4. `notification_events`
- `id`, `appointment_id` (FK → `appointments.id ON DELETE CASCADE`), `event_type` (`request_received|confirmed|rescheduled|cancelled|reminder`), `channel` (`whatsapp|email`), `status` (`pending_provider|queued|sent|failed|unavailable`), `payload_summary`, `created_at`
- Index: `idx_notifications_appointment (appointment_id, created_at)`
