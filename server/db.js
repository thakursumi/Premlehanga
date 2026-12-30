import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { seedInitialCatalogIfEmpty } from './seedCatalog.js'

const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'prem-appointments.sqlite')

export function resolveDbPath(overridePath) {
  if (overridePath) return overridePath
  return process.env.APPOINTMENTS_DB_PATH || DEFAULT_DB_PATH
}

const MIGRATIONS = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS availability_config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        is_live_slots_configured INTEGER NOT NULL DEFAULT 0 CHECK (is_live_slots_configured IN (0, 1)),
        timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
        working_days_json TEXT NOT NULL DEFAULT '[1,2,3,4,5,6]',
        open_time TEXT NOT NULL DEFAULT '11:00',
        close_time TEXT NOT NULL DEFAULT '19:00',
        slot_interval_minutes INTEGER NOT NULL DEFAULT 60 CHECK (slot_interval_minutes BETWEEN 15 AND 240),
        duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 15 AND 240),
        slot_capacity INTEGER NOT NULL DEFAULT 2 CHECK (slot_capacity BETWEEN 1 AND 20),
        buffer_minutes INTEGER NOT NULL DEFAULT 0 CHECK (buffer_minutes BETWEEN 0 AND 120),
        advance_window_days INTEGER NOT NULL DEFAULT 60 CHECK (advance_window_days BETWEEN 1 AND 365),
        min_notice_hours INTEGER NOT NULL DEFAULT 24 CHECK (min_notice_hours BETWEEN 0 AND 720),
        pending_reserves_capacity INTEGER NOT NULL DEFAULT 1 CHECK (pending_reserves_capacity IN (0, 1)),
        blocked_dates_json TEXT NOT NULL DEFAULT '[]',
        holidays_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS appointments (
        id TEXT PRIMARY KEY,
        booking_reference TEXT NOT NULL UNIQUE,
        lookup_token_hash TEXT NOT NULL,
        idempotency_key TEXT UNIQUE,
        customer_name TEXT NOT NULL,
        phone_raw TEXT NOT NULL,
        phone_normalized TEXT NOT NULL,
        email TEXT,
        preferred_date TEXT NOT NULL,
        time_slot TEXT,
        timezone TEXT NOT NULL,
        occasion TEXT NOT NULL,
        collection_slug TEXT,
        collection_title TEXT,
        product_slugs_json TEXT NOT NULL DEFAULT '[]',
        customer_note TEXT,
        marketing_consent INTEGER NOT NULL DEFAULT 0 CHECK (marketing_consent IN (0, 1)),
        status TEXT NOT NULL CHECK (status IN ('Pending', 'Confirmed', 'Rescheduled', 'Cancelled', 'Completed', 'No Show')),
        cancellation_reason TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_appointments_date_slot
        ON appointments (preferred_date, time_slot, status);

      CREATE INDEX IF NOT EXISTS idx_appointments_status
        ON appointments (status, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_appointments_phone
        ON appointments (phone_normalized);

      CREATE TABLE IF NOT EXISTS appointment_status_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
        previous_status TEXT,
        new_status TEXT NOT NULL,
        actor TEXT NOT NULL,
        reason TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_history_appointment
        ON appointment_status_history (appointment_id, created_at);

      CREATE TABLE IF NOT EXISTS notification_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
        event_type TEXT NOT NULL CHECK (event_type IN ('request_received', 'confirmed', 'rescheduled', 'cancelled', 'reminder')),
        channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email')),
        status TEXT NOT NULL CHECK (status IN ('pending_provider', 'queued', 'sent', 'failed', 'unavailable')),
        payload_summary TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_notifications_appointment
        ON notification_events (appointment_id, created_at);
    `,
  },
  {
    version: 2,
    sql: `
      CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('owner', 'studio_manager', 'catalogue_manager', 'viewer')),
        password_hash TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at TEXT NOT NULL,
        last_login_at TEXT
      );

      CREATE TABLE IF NOT EXISTS admin_sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user ON admin_sessions (user_id);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_id TEXT,
        actor_email TEXT,
        actor_role TEXT,
        action TEXT NOT NULL,
        resource_type TEXT NOT NULL,
        resource_id TEXT,
        summary TEXT,
        outcome TEXT NOT NULL CHECK (outcome IN ('success', 'denied', 'failure')),
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at DESC);

      CREATE TABLE IF NOT EXISTS enquiries (
        id TEXT PRIMARY KEY,
        customer_name TEXT NOT NULL,
        contact TEXT NOT NULL,
        enquiry_type TEXT NOT NULL DEFAULT 'general',
        collection_slug TEXT,
        product_slugs_json TEXT NOT NULL DEFAULT '[]',
        source_page TEXT,
        note TEXT,
        status TEXT NOT NULL CHECK (status IN ('New', 'Contacted', 'Follow-up Required', 'Appointment Requested', 'Converted', 'Closed')) DEFAULT 'New',
        internal_note TEXT,
        follow_up_date TEXT,
        linked_appointment_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries (status, created_at DESC);

      CREATE TABLE IF NOT EXISTS collections (
        slug TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        short TEXT NOT NULL DEFAULT '',
        number TEXT NOT NULL DEFAULT '01',
        variant TEXT NOT NULL DEFAULT 'carmine',
        image TEXT NOT NULL DEFAULT '',
        image_alt TEXT NOT NULL DEFAULT '',
        concept_media INTEGER NOT NULL DEFAULT 1 CHECK (concept_media IN (0, 1)),
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
        seo_title TEXT,
        seo_description TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS products (
        slug TEXT PRIMARY KEY,
        id TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        collection_slug TEXT NOT NULL REFERENCES collections(slug) ON DELETE RESTRICT,
        category TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        variant TEXT NOT NULL DEFAULT 'carmine',
        number TEXT NOT NULL DEFAULT '01',
        image TEXT NOT NULL DEFAULT '',
        image_alt TEXT NOT NULL DEFAULT '',
        price_mode TEXT NOT NULL DEFAULT 'enquiry' CHECK (price_mode IN ('enquiry', 'fixed')),
        price_amount INTEGER,
        attributes_json TEXT NOT NULL DEFAULT '{}',
        concept_media INTEGER NOT NULL DEFAULT 0 CHECK (concept_media IN (0, 1)),
        demo INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0, 1)),
        status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
        seo_title TEXT,
        seo_description TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_products_collection ON products (collection_slug, status);

      CREATE TABLE IF NOT EXISTS media_assets (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL UNIQUE,
        url TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        alt_text TEXT NOT NULL DEFAULT '',
        association_type TEXT,
        association_id TEXT,
        uploaded_by TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS site_content (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
        updated_by TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS business_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        studio_name TEXT NOT NULL,
        instagram_handle TEXT NOT NULL,
        instagram_url TEXT NOT NULL,
        studio_visit_copy TEXT NOT NULL,
        verified_address TEXT NOT NULL DEFAULT '',
        verified_phone TEXT NOT NULL DEFAULT '',
        verified_email TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL
      );

      ALTER TABLE appointments ADD COLUMN internal_note TEXT;
    `,
  },
  {
    version: 3,
    sql: `
      CREATE TABLE IF NOT EXISTS notification_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        reminders_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminders_enabled IN (0, 1)),
        reminder_hours_before INTEGER NOT NULL DEFAULT 24 CHECK (reminder_hours_before BETWEEN 1 AND 168),
        reminder_require_confirmed INTEGER NOT NULL DEFAULT 1 CHECK (reminder_require_confirmed IN (0, 1)),
        studio_notify_email TEXT NOT NULL DEFAULT '',
        studio_notify_whatsapp TEXT NOT NULL DEFAULT '',
        whatsapp_enquiry_number TEXT NOT NULL DEFAULT '',
        whatsapp_enquiry_enabled INTEGER NOT NULL DEFAULT 0 CHECK (whatsapp_enquiry_enabled IN (0, 1)),
        email_enabled INTEGER NOT NULL DEFAULT 1 CHECK (email_enabled IN (0, 1)),
        whatsapp_enabled INTEGER NOT NULL DEFAULT 1 CHECK (whatsapp_enabled IN (0, 1)),
        max_retries INTEGER NOT NULL DEFAULT 4 CHECK (max_retries BETWEEN 1 AND 8),
        retention_days INTEGER NOT NULL DEFAULT 180 CHECK (retention_days BETWEEN 7 AND 1825),
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notification_outbox (
        id TEXT PRIMARY KEY,
        dedupe_key TEXT NOT NULL UNIQUE,
        appointment_id TEXT REFERENCES appointments(id) ON DELETE CASCADE,
        enquiry_id TEXT REFERENCES enquiries(id) ON DELETE CASCADE,
        event_type TEXT NOT NULL CHECK (event_type IN (
          'appointment_request_received',
          'appointment_confirmed',
          'appointment_rescheduled',
          'appointment_cancelled',
          'appointment_reminder',
          'studio_new_appointment',
          'studio_new_enquiry',
          'enquiry_acknowledgement'
        )),
        channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email')),
        recipient_role TEXT NOT NULL CHECK (recipient_role IN ('customer', 'studio')),
        recipient_address TEXT NOT NULL DEFAULT '',
        template_id TEXT NOT NULL,
        payload_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL CHECK (status IN (
          'Pending',
          'Scheduled',
          'Processing',
          'Accepted by Provider',
          'Delivered',
          'Failed',
          'Cancelled',
          'Skipped'
        )),
        provider TEXT NOT NULL DEFAULT 'unconfigured',
        provider_message_id TEXT,
        scheduled_for TEXT NOT NULL,
        attempt_count INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 4,
        last_attempt_at TEXT,
        next_retry_at TEXT,
        failure_category TEXT,
        failure_message TEXT,
        retryable INTEGER NOT NULL DEFAULT 0 CHECK (retryable IN (0, 1)),
        locked_at TEXT,
        locked_by TEXT,
        delivered_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_outbox_due
        ON notification_outbox (status, scheduled_for, next_retry_at);

      CREATE INDEX IF NOT EXISTS idx_outbox_appointment
        ON notification_outbox (appointment_id, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_outbox_provider_msg
        ON notification_outbox (provider, provider_message_id);

      CREATE TABLE IF NOT EXISTS webhook_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        provider TEXT NOT NULL CHECK (provider IN ('whatsapp_cloud', 'resend')),
        event_dedupe_key TEXT NOT NULL UNIQUE,
        provider_message_id TEXT,
        status_received TEXT,
        event_timestamp TEXT,
        outcome TEXT NOT NULL CHECK (outcome IN ('processed', 'duplicate', 'ignored_out_of_order', 'unmatched')),
        received_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_webhook_msg
        ON webhook_events (provider, provider_message_id, received_at DESC);

      ALTER TABLE enquiries ADD COLUMN assigned_to TEXT;
    `,
  },
  {
    version: 4,
    sql: `
      ALTER TABLE business_settings ADD COLUMN business_hours TEXT NOT NULL DEFAULT '';
      ALTER TABLE business_settings ADD COLUMN maps_url TEXT NOT NULL DEFAULT '';
      ALTER TABLE business_settings ADD COLUMN footer_tagline TEXT NOT NULL DEFAULT 'Elegance, made unforgettable.';
    `,
  },
]

export function openDatabase(overridePath) {
  const dbPath = resolveDbPath(overridePath)
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  }
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `)

  const hasVersion = db.prepare('SELECT 1 FROM schema_migrations WHERE version = ?')
  const recordVersion = db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)')

  for (const migration of MIGRATIONS) {
    if (!hasVersion.get(migration.version)) {
      const tx = db.transaction(() => {
        db.exec(migration.sql)
        recordVersion.run(migration.version, new Date().toISOString())
      })
      tx()
    }
  }

  // Ensure default availability row exists (is_live_slots_configured = 0 until studio confirms hours)
  const existingConfig = db.prepare('SELECT id FROM availability_config WHERE id = 1').get()
  if (!existingConfig) {
    const tz = process.env.STUDIO_TIMEZONE || 'Asia/Kolkata'
    db.prepare(`
      INSERT INTO availability_config (id, is_live_slots_configured, timezone, updated_at)
      VALUES (1, 0, ?, ?)
    `).run(tz, new Date().toISOString())
  }

  // Ensure singleton notification settings row exists (zero fake phone/email defaults)
  const existingNotifSettings = db.prepare('SELECT id FROM notification_settings WHERE id = 1').get()
  if (!existingNotifSettings) {
    db.prepare(`
      INSERT INTO notification_settings (id, updated_at)
      VALUES (1, ?)
    `).run(new Date().toISOString())
  }

  // Idempotent migration seed preserving existing Phase 01–13 static catalogue
  seedInitialCatalogIfEmpty(db)

  return db
}
