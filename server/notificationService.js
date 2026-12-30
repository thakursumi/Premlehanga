import crypto from 'node:crypto'
import {
  isResendConfigured,
  isWhatsAppConfigured,
  probeEmailProvider,
  probeWhatsAppProvider,
  redactSecrets,
  sendResendEmail,
  sendWhatsAppTemplate,
} from './notificationProviders.js'
import { resolveWhatsAppTemplateConfig, TEMPLATE_INVENTORY } from './notificationTemplates.js'
import { maskPhone } from './security.js'
import {
  shouldApplyWebhookStatus,
  verifyResendWebhookSignature,
  verifyWhatsAppChallenge,
  verifyWhatsAppSignature,
} from './webhookSecurity.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const BACKOFF_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000] // 1m, 5m, 15m, 1h
const STALE_LEASE_MS = 5 * 60_000

function maskEmail(email) {
  const s = String(email || '')
  const [user, domain] = s.split('@')
  if (!user || !domain) return s ? '•••' : ''
  return `${user.slice(0, 2)}${'•'.repeat(Math.max(2, user.length - 2))}@${domain}`
}

function maskRecipient(channel, address) {
  if (!address) return ''
  return channel === 'email' ? maskEmail(address) : maskPhone(address)
}

/**
 * Computes UTC ISO timestamp for a local date + HH:MM in the given IANA timezone.
 */
export function localDateTimeToUtcIso(dateStr, timeStr = '10:00', timeZone = 'Asia/Kolkata') {
  const [y, m, d] = String(dateStr).split('-').map(Number)
  const [hh, mm] = String(timeStr || '10:00').split(':').map(Number)
  const approxUtc = Date.UTC(y, m - 1, d, hh || 10, mm || 0, 0)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date(approxUtc))
  const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0)
  const localAsUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'))
  const offsetMs = localAsUtc - approxUtc
  return new Date(approxUtc - offsetMs).toISOString()
}

export function createNotificationService(db, { env = process.env, fetchImpl = fetch } = {}) {
  function getSettings() {
    const row = db.prepare('SELECT * FROM notification_settings WHERE id = 1').get()
    return {
      remindersEnabled: Boolean(row.reminders_enabled),
      reminderHoursBefore: row.reminder_hours_before,
      reminderRequireConfirmed: Boolean(row.reminder_require_confirmed),
      studioNotifyEmail: row.studio_notify_email || env.STUDIO_NOTIFY_EMAIL || '',
      studioNotifyWhatsApp: row.studio_notify_whatsapp || '',
      whatsappEnquiryNumber: row.whatsapp_enquiry_number || env.WHATSAPP_ENQUIRY_NUMBER || '',
      whatsappEnquiryEnabled: Boolean(row.whatsapp_enquiry_enabled),
      emailEnabled: Boolean(row.email_enabled),
      whatsappEnabled: Boolean(row.whatsapp_enabled),
      maxRetries: row.max_retries,
      retentionDays: row.retention_days,
      updatedAt: row.updated_at,
    }
  }

  function getPublicWhatsAppEnquiry() {
    const s = getSettings()
    const digits = String(s.whatsappEnquiryNumber || '').replace(/\D/g, '')
    if (!s.whatsappEnquiryEnabled || digits.length < 7 || digits.length > 15) {
      return { enabled: false, number: null, url: null }
    }
    return {
      enabled: true,
      number: `+${digits}`,
      url: `https://wa.me/${digits}`,
    }
  }

  function getStudioContext() {
    const s = db.prepare('SELECT * FROM business_settings WHERE id = 1').get()
    return {
      studioName: s?.studio_name || 'Prem Lehanga Studio',
      instagramHandle: s?.instagram_handle || '@premlehangastudio',
      verifiedAddress: s?.verified_address || '',
      verifiedPhone: s?.verified_phone || '',
      verifiedEmail: s?.verified_email || '',
    }
  }

  function updateSettings(payload) {
    const cur = db.prepare('SELECT * FROM notification_settings WHERE id = 1').get()
    const notifyEmail = 'studioNotifyEmail' in (payload || {}) ? String(payload.studioNotifyEmail || '').trim().toLowerCase() : cur.studio_notify_email
    if (notifyEmail && !EMAIL_RE.test(notifyEmail)) {
      return { ok: false, status: 400, error: 'Studio notification email format is invalid.' }
    }
    const notifyWa = 'studioNotifyWhatsApp' in (payload || {}) ? String(payload.studioNotifyWhatsApp || '').trim() : cur.studio_notify_whatsapp
    if (notifyWa) {
      const digits = notifyWa.replace(/\D/g, '')
      if (digits.length < 7 || digits.length > 15) return { ok: false, status: 400, error: 'Studio WhatsApp number must contain 7–15 digits.' }
    }
    const waPublic = 'whatsappEnquiryNumber' in (payload || {}) ? String(payload.whatsappEnquiryNumber || '').trim() : cur.whatsapp_enquiry_number
    if (waPublic) {
      const digits = waPublic.replace(/\D/g, '')
      if (digits.length < 7 || digits.length > 15) return { ok: false, status: 400, error: 'Public WhatsApp Business number must contain 7–15 digits.' }
    }
    const hours = Math.min(168, Math.max(1, Number(payload?.reminderHoursBefore ?? cur.reminder_hours_before) || 24))
    const retries = Math.min(8, Math.max(1, Number(payload?.maxRetries ?? cur.max_retries) || 4))
    const retention = Math.min(1825, Math.max(7, Number(payload?.retentionDays ?? cur.retention_days) || 180))

    db.prepare(`
      UPDATE notification_settings SET
        reminders_enabled = ?, reminder_hours_before = ?, reminder_require_confirmed = ?,
        studio_notify_email = ?, studio_notify_whatsapp = ?,
        whatsapp_enquiry_number = ?, whatsapp_enquiry_enabled = ?,
        email_enabled = ?, whatsapp_enabled = ?,
        max_retries = ?, retention_days = ?, updated_at = ?
      WHERE id = 1
    `).run(
      'remindersEnabled' in (payload || {}) ? (payload.remindersEnabled ? 1 : 0) : cur.reminders_enabled,
      hours,
      'reminderRequireConfirmed' in (payload || {}) ? (payload.reminderRequireConfirmed ? 1 : 0) : cur.reminder_require_confirmed,
      notifyEmail,
      notifyWa,
      waPublic,
      'whatsappEnquiryEnabled' in (payload || {}) ? (payload.whatsappEnquiryEnabled ? 1 : 0) : cur.whatsapp_enquiry_enabled,
      'emailEnabled' in (payload || {}) ? (payload.emailEnabled ? 1 : 0) : cur.email_enabled,
      'whatsappEnabled' in (payload || {}) ? (payload.whatsappEnabled ? 1 : 0) : cur.whatsapp_enabled,
      retries,
      retention,
      new Date().toISOString(),
    )
    return { ok: true, status: 200, settings: getSettings() }
  }

  function insertOutboxJob({
    dedupeKey,
    appointmentId = null,
    enquiryId = null,
    eventType,
    channel,
    recipientRole,
    recipientAddress,
    templateId,
    payload = {},
    scheduledFor = new Date().toISOString(),
    initialStatus = 'Pending',
    failureCategory = null,
    failureMessage = null,
  }) {
    const now = new Date().toISOString()
    const settings = getSettings()
    const id = crypto.randomUUID()
    const provider = channel === 'email' ? (isResendConfigured(env).configured ? 'resend' : 'unconfigured') : (isWhatsAppConfigured(env).configured ? 'whatsapp_cloud' : 'unconfigured')

    try {
      db.prepare(`
        INSERT INTO notification_outbox (
          id, dedupe_key, appointment_id, enquiry_id, event_type, channel, recipient_role,
          recipient_address, template_id, payload_json, status, provider, scheduled_for,
          max_attempts, failure_category, failure_message, retryable, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
      `).run(
        id, dedupeKey, appointmentId, enquiryId, eventType, channel, recipientRole,
        recipientAddress || '', templateId, JSON.stringify(payload), initialStatus, provider, scheduledFor,
        settings.maxRetries, failureCategory, failureMessage, now, now,
      )
      return id
    } catch (err) {
      if (String(err?.code || '').includes('UNIQUE') || String(err?.message || '').includes('UNIQUE')) {
        return null // Idempotent duplicate ignored cleanly
      }
      throw err
    }
  }

  function determineInitialState({ channel, recipientAddress, eventType, enabled }) {
    if (!enabled) {
      return { status: 'Skipped', category: 'channel_disabled', message: `${channel} channel is disabled in settings.` }
    }
    if (!recipientAddress) {
      return { status: 'Skipped', category: 'missing_contact', message: `No ${channel} destination provided.` }
    }
    if (channel === 'email') {
      if (!isResendConfigured(env).configured) {
        return { status: 'Pending', category: 'missing_credentials', message: 'Awaiting Resend API key and verified sender identity.' }
      }
      return { status: 'Pending', category: null, message: null }
    }
    // WhatsApp requires both credentials AND an approved template name
    if (!isWhatsAppConfigured(env).configured) {
      return { status: 'Pending', category: 'missing_credentials', message: 'Awaiting Meta WhatsApp Cloud API credentials.' }
    }
    if (!resolveWhatsAppTemplateConfig(eventType, env)) {
      return { status: 'Skipped', category: 'unapproved_template', message: `Meta-approved template env var not set for ${eventType}.` }
    }
    return { status: 'Pending', category: null, message: null }
  }

  function cancelPendingReminders(appointmentId, reason = 'Superseded by appointment status or schedule change.') {
    const now = new Date().toISOString()
    const info = db.prepare(`
      UPDATE notification_outbox
      SET status = 'Cancelled', failure_message = ?, locked_at = NULL, locked_by = NULL, updated_at = ?
      WHERE appointment_id = ? AND event_type = 'appointment_reminder' AND status IN ('Pending', 'Scheduled', 'Failed')
    `).run(reason.slice(0, 300), now, appointmentId)
    return info.changes
  }

  function scheduleReminderForAppointment(row, { scheduleVersion = '' } = {}) {
    const settings = getSettings()
    if (!settings.remindersEnabled) return 0
    if (settings.reminderRequireConfirmed && row.status !== 'Confirmed') return 0

    const apptUtcIso = localDateTimeToUtcIso(row.preferred_date, row.time_slot || '10:00', row.timezone || 'Asia/Kolkata')
    const remindAtMs = Date.parse(apptUtcIso) - settings.reminderHoursBefore * 3600_000
    if (!Number.isFinite(remindAtMs) || remindAtMs <= Date.now()) {
      return 0 // Appointment is inside the reminder lead window or already past
    }
    const scheduledFor = new Date(remindAtMs).toISOString()
    const ver = scheduleVersion || `${row.preferred_date}_${row.time_slot || 'flex'}_${row.updated_at}`
    const payload = {
      bookingReference: row.booking_reference,
      customerName: row.customer_name,
      preferredDate: row.preferred_date,
      timeSlot: row.time_slot || null,
      timezone: row.timezone || 'Asia/Kolkata',
      occasion: row.occasion,
      collectionTitle: row.collection_title || null,
      status: row.status,
    }

    let created = 0
    if (row.email && settings.emailEnabled) {
      const id = insertOutboxJob({
        dedupeKey: `rem:${row.id}:email:${ver}`,
        appointmentId: row.id,
        eventType: 'appointment_reminder',
        channel: 'email',
        recipientRole: 'customer',
        recipientAddress: row.email,
        templateId: 'appointment_reminder',
        payload,
        scheduledFor,
        initialStatus: 'Scheduled',
      })
      if (id) created += 1
    }
    if (row.phone_normalized && settings.whatsappEnabled) {
      const tmpl = resolveWhatsAppTemplateConfig('appointment_reminder', env)
      const waReady = isWhatsAppConfigured(env).configured && Boolean(tmpl)
      const id = insertOutboxJob({
        dedupeKey: `rem:${row.id}:wa:${ver}`,
        appointmentId: row.id,
        eventType: 'appointment_reminder',
        channel: 'whatsapp',
        recipientRole: 'customer',
        recipientAddress: row.phone_normalized,
        templateId: tmpl?.templateName || 'appointment_reminder',
        payload,
        scheduledFor,
        initialStatus: waReady ? 'Scheduled' : (isWhatsAppConfigured(env).configured ? 'Skipped' : 'Scheduled'),
        failureCategory: waReady ? null : (isWhatsAppConfigured(env).configured ? 'unapproved_template' : 'missing_credentials'),
        failureMessage: waReady ? null : 'Awaiting WhatsApp credentials or approved reminder template.',
      })
      if (id) created += 1
    }
    return created
  }

  function enqueueAppointmentEvent(eventType, row, { reason = null, dedupeSuffix = '' } = {}) {
    try {
      const settings = getSettings()
      const suffix = dedupeSuffix || `${row.status}_${row.preferred_date}_${row.time_slot || 'flex'}`
      const payload = {
        bookingReference: row.booking_reference,
        customerName: row.customer_name,
        phoneMasked: maskPhone(row.phone_normalized),
        preferredDate: row.preferred_date,
        timeSlot: row.time_slot || null,
        timezone: row.timezone || 'Asia/Kolkata',
        occasion: row.occasion,
        collectionTitle: row.collection_title || null,
        status: row.status,
        reason,
      }

      // Customer WhatsApp
      const waInit = determineInitialState({
        channel: 'whatsapp',
        recipientAddress: row.phone_normalized,
        eventType,
        enabled: settings.whatsappEnabled,
      })
      insertOutboxJob({
        dedupeKey: `appt:${row.id}:${eventType}:cust:wa:${suffix}`,
        appointmentId: row.id,
        eventType,
        channel: 'whatsapp',
        recipientRole: 'customer',
        recipientAddress: row.phone_normalized,
        templateId: resolveWhatsAppTemplateConfig(eventType, env)?.templateName || eventType,
        payload,
        initialStatus: waInit.status,
        failureCategory: waInit.category,
        failureMessage: waInit.message,
      })

      // Customer Email (only if customer provided an email)
      const emInit = determineInitialState({
        channel: 'email',
        recipientAddress: row.email,
        eventType,
        enabled: settings.emailEnabled,
      })
      insertOutboxJob({
        dedupeKey: `appt:${row.id}:${eventType}:cust:em:${suffix}`,
        appointmentId: row.id,
        eventType,
        channel: 'email',
        recipientRole: 'customer',
        recipientAddress: row.email || '',
        templateId: eventType,
        payload,
        initialStatus: emInit.status,
        failureCategory: emInit.category,
        failureMessage: emInit.message,
      })

      // Studio alert on new request (only when verified studio destination is configured)
      if (eventType === 'appointment_request_received') {
        if (settings.studioNotifyEmail) {
          const sEm = determineInitialState({ channel: 'email', recipientAddress: settings.studioNotifyEmail, eventType: 'studio_new_appointment', enabled: settings.emailEnabled })
          insertOutboxJob({
            dedupeKey: `appt:${row.id}:studio_new_appointment:em`,
            appointmentId: row.id,
            eventType: 'studio_new_appointment',
            channel: 'email',
            recipientRole: 'studio',
            recipientAddress: settings.studioNotifyEmail,
            templateId: 'studio_new_appointment',
            payload,
            initialStatus: sEm.status,
            failureCategory: sEm.category,
            failureMessage: sEm.message,
          })
        }
        if (settings.studioNotifyWhatsApp) {
          const sWa = determineInitialState({ channel: 'whatsapp', recipientAddress: settings.studioNotifyWhatsApp, eventType: 'studio_new_appointment', enabled: settings.whatsappEnabled })
          insertOutboxJob({
            dedupeKey: `appt:${row.id}:studio_new_appointment:wa`,
            appointmentId: row.id,
            eventType: 'studio_new_appointment',
            channel: 'whatsapp',
            recipientRole: 'studio',
            recipientAddress: settings.studioNotifyWhatsApp,
            templateId: resolveWhatsAppTemplateConfig('studio_new_appointment', env)?.templateName || 'studio_new_appointment',
            payload,
            initialStatus: sWa.status,
            failureCategory: sWa.category,
            failureMessage: sWa.message,
          })
        }
      }

      // Lifecycle reminder synchronization
      if (eventType === 'appointment_cancelled') {
        cancelPendingReminders(row.id, 'Appointment cancelled.')
      } else if (eventType === 'appointment_rescheduled') {
        cancelPendingReminders(row.id, 'Superseded by rescheduled date/time.')
        scheduleReminderForAppointment(row)
      } else if (eventType === 'appointment_confirmed') {
        scheduleReminderForAppointment(row)
      }
    } catch (err) {
      // Never allow notification queue issues to roll back an appointment write.
      console.error('[notifications] enqueue error:', redactSecrets(err?.message || 'Error', env))
    }
  }

  function enqueueEnquiryEvent(enquiryRow) {
    try {
      const settings = getSettings()
      const payload = {
        enquiryId: enquiryRow.id,
        customerName: enquiryRow.customer_name,
        enquiryType: enquiryRow.enquiry_type,
        status: enquiryRow.status,
      }
      if (settings.studioNotifyEmail) {
        const sEm = determineInitialState({ channel: 'email', recipientAddress: settings.studioNotifyEmail, eventType: 'studio_new_enquiry', enabled: settings.emailEnabled })
        insertOutboxJob({
          dedupeKey: `enq:${enquiryRow.id}:studio:em`,
          enquiryId: enquiryRow.id,
          eventType: 'studio_new_enquiry',
          channel: 'email',
          recipientRole: 'studio',
          recipientAddress: settings.studioNotifyEmail,
          templateId: 'studio_new_enquiry',
          payload,
          initialStatus: sEm.status,
          failureCategory: sEm.category,
          failureMessage: sEm.message,
        })
      }
      if (enquiryRow.contact && EMAIL_RE.test(enquiryRow.contact.trim().toLowerCase())) {
        const cEm = determineInitialState({ channel: 'email', recipientAddress: enquiryRow.contact.trim().toLowerCase(), eventType: 'enquiry_acknowledgement', enabled: settings.emailEnabled })
        insertOutboxJob({
          dedupeKey: `enq:${enquiryRow.id}:ack:em`,
          enquiryId: enquiryRow.id,
          eventType: 'enquiry_acknowledgement',
          channel: 'email',
          recipientRole: 'customer',
          recipientAddress: enquiryRow.contact.trim().toLowerCase(),
          templateId: 'enquiry_acknowledgement',
          payload,
          initialStatus: cEm.status,
          failureCategory: cEm.category,
          failureMessage: cEm.message,
        })
      }
    } catch (err) {
      console.error('[notifications] enquiry enqueue error:', redactSecrets(err?.message || 'Error', env))
    }
  }

  // ---- Atomic Queue Worker (Safe for Concurrent Workers & Restarts) ----

  function claimNextJobs(workerId, limit = 10) {
    const nowIso = new Date().toISOString()
    const staleBeforeIso = new Date(Date.now() - STALE_LEASE_MS).toISOString()

    const tx = db.transaction(() => {
      // Recover stale Processing leases from interrupted workers first
      db.prepare(`
        UPDATE notification_outbox
        SET status = 'Pending', locked_at = NULL, locked_by = NULL, updated_at = ?
        WHERE status = 'Processing' AND locked_at IS NOT NULL AND locked_at < ?
      `).run(nowIso, staleBeforeIso)

      const candidates = db.prepare(`
        SELECT id FROM notification_outbox
        WHERE (
          (status IN ('Pending', 'Scheduled') AND scheduled_for <= ?)
          OR (status = 'Failed' AND retryable = 1 AND attempt_count < max_attempts AND (next_retry_at IS NULL OR next_retry_at <= ?))
        )
        ORDER BY scheduled_for ASC, created_at ASC
        LIMIT ?
      `).all(nowIso, nowIso, Math.min(50, Math.max(1, limit)))

      const claimed = []
      const claimStmt = db.prepare(`
        UPDATE notification_outbox
        SET status = 'Processing', locked_at = ?, locked_by = ?, attempt_count = attempt_count + 1, last_attempt_at = ?, updated_at = ?
        WHERE id = ? AND status IN ('Pending', 'Scheduled', 'Failed')
      `)
      const getStmt = db.prepare('SELECT * FROM notification_outbox WHERE id = ?')

      for (const row of candidates) {
        const res = claimStmt.run(nowIso, workerId, nowIso, nowIso, row.id)
        if (res.changes === 1) claimed.push(getStmt.get(row.id))
      }
      return claimed
    })

    return tx.immediate()
  }

  async function processDueNotifications({ workerId = `worker-${crypto.randomUUID().slice(0, 8)}`, limit = 10 } = {}) {
    const jobs = claimNextJobs(workerId, limit)
    const studio = getStudioContext()
    const summary = { workerId, claimed: jobs.length, accepted: 0, skipped: 0, failed: 0, deferredMissingCreds: 0 }

    for (const job of jobs) {
      // Verify appointment eligibility before sending scheduled reminders
      if (job.event_type === 'appointment_reminder' && job.appointment_id) {
        const appt = db.prepare('SELECT status FROM appointments WHERE id = ?').get(job.appointment_id)
        const s = getSettings()
        if (!appt || ['Cancelled', 'Completed', 'No Show'].includes(appt.status) || (s.reminderRequireConfirmed && appt.status !== 'Confirmed')) {
          db.prepare("UPDATE notification_outbox SET status = 'Cancelled', failure_message = 'Appointment no longer eligible for reminder.', locked_at = NULL, locked_by = NULL, updated_at = ? WHERE id = ?")
            .run(new Date().toISOString(), job.id)
          summary.skipped += 1
          continue
        }
      }

      let data = {}
      try { data = JSON.parse(job.payload_json || '{}') } catch { data = {} }

      // Keep unconfigured channels honestly Pending without burning retry attempts
      if (job.channel === 'email' && !isResendConfigured(env).configured) {
        db.prepare(`
          UPDATE notification_outbox
          SET status = 'Pending', attempt_count = MAX(0, attempt_count - 1), provider = 'unconfigured',
              failure_category = 'missing_credentials', failure_message = 'Resend API key or sender email not configured.',
              retryable = 0, locked_at = NULL, locked_by = NULL, updated_at = ?
          WHERE id = ?
        `).run(new Date().toISOString(), job.id)
        summary.deferredMissingCreds += 1
        continue
      }
      if (job.channel === 'whatsapp' && !isWhatsAppConfigured(env).configured) {
        db.prepare(`
          UPDATE notification_outbox
          SET status = 'Pending', attempt_count = MAX(0, attempt_count - 1), provider = 'unconfigured',
              failure_category = 'missing_credentials', failure_message = 'WhatsApp Cloud API credentials not configured.',
              retryable = 0, locked_at = NULL, locked_by = NULL, updated_at = ?
          WHERE id = ?
        `).run(new Date().toISOString(), job.id)
        summary.deferredMissingCreds += 1
        continue
      }

      const result = job.channel === 'email'
        ? await sendResendEmail(job, data, studio, { env, fetchImpl })
        : await sendWhatsAppTemplate(job, data, { env, fetchImpl })

      const nowIso = new Date().toISOString()
      if (result.ok) {
        db.prepare(`
          UPDATE notification_outbox
          SET status = 'Accepted by Provider', provider = ?, provider_message_id = ?,
              failure_category = NULL, failure_message = NULL, retryable = 0,
              next_retry_at = NULL, locked_at = NULL, locked_by = NULL, updated_at = ?
          WHERE id = ?
        `).run(result.provider, result.providerMessageId, nowIso, job.id)
        summary.accepted += 1
      } else {
        const canRetry = Boolean(result.retryable && job.attempt_count < job.max_attempts)
        const backoff = BACKOFF_MS[Math.min(BACKOFF_MS.length - 1, Math.max(0, job.attempt_count - 1))]
        const nextRetryAt = canRetry ? new Date(Date.now() + backoff).toISOString() : null
        const nextStatus = result.category === 'unapproved_template' ? 'Skipped' : 'Failed'
        db.prepare(`
          UPDATE notification_outbox
          SET status = ?, provider = ?, failure_category = ?, failure_message = ?,
              retryable = ?, next_retry_at = ?, locked_at = NULL, locked_by = NULL, updated_at = ?
          WHERE id = ?
        `).run(nextStatus, result.provider, result.category, redactSecrets(result.message, env), canRetry ? 1 : 0, nextRetryAt, nowIso, job.id)
        if (nextStatus === 'Skipped') summary.skipped += 1
        else summary.failed += 1
      }
    }

    return summary
  }

  // ---- Verified Webhooks ----

  function applyStatusUpdate({ provider, dedupeKey, messageId, rawStatus, eventTimestamp }) {
    const nowIso = new Date().toISOString()
    const statusMap = {
      sent: 'Accepted by Provider',
      delivered: 'Delivered',
      read: 'Delivered',
      failed: 'Failed',
      bounced: 'Failed',
      complained: 'Failed',
      'email.sent': 'Accepted by Provider',
      'email.delivered': 'Delivered',
      'email.bounced': 'Failed',
      'email.failed': 'Failed',
      'email.complained': 'Failed',
    }
    const mapped = statusMap[String(rawStatus || '').toLowerCase()]
    if (!mapped) return 'unmatched'

    const tx = db.transaction(() => {
      try {
        db.prepare(`
          INSERT INTO webhook_events (provider, event_dedupe_key, provider_message_id, status_received, event_timestamp, outcome, received_at)
          VALUES (?, ?, ?, ?, ?, 'processed', ?)
        `).run(provider, dedupeKey, messageId, rawStatus, eventTimestamp || nowIso, nowIso)
      } catch (err) {
        if (String(err?.message || '').includes('UNIQUE')) return 'duplicate'
        throw err
      }

      const row = db.prepare('SELECT * FROM notification_outbox WHERE provider = ? AND provider_message_id = ?').get(provider, messageId)
      if (!row) {
        db.prepare("UPDATE webhook_events SET outcome = 'unmatched' WHERE event_dedupe_key = ?").run(dedupeKey)
        return 'unmatched'
      }

      if (!shouldApplyWebhookStatus(row.status, mapped)) {
        db.prepare("UPDATE webhook_events SET outcome = 'ignored_out_of_order' WHERE event_dedupe_key = ?").run(dedupeKey)
        return 'ignored_out_of_order'
      }

      db.prepare(`
        UPDATE notification_outbox
        SET status = ?, delivered_at = CASE WHEN ? = 'Delivered' THEN ? ELSE delivered_at END,
            failure_category = CASE WHEN ? = 'Failed' THEN COALESCE(failure_category, 'permanent_rejection') ELSE failure_category END,
            retryable = CASE WHEN ? = 'Failed' THEN 0 ELSE retryable END,
            updated_at = ?
        WHERE id = ?
      `).run(mapped, mapped, eventTimestamp || nowIso, mapped, mapped, nowIso, row.id)

      return 'processed'
    })

    return tx.immediate()
  }

  function handleWhatsAppWebhookGet(searchParams) {
    return verifyWhatsAppChallenge(searchParams, env.WHATSAPP_WEBHOOK_VERIFY_TOKEN)
  }

  function handleWhatsAppWebhookPost(rawBuffer, signatureHeader) {
    const check = verifyWhatsAppSignature(rawBuffer, signatureHeader, env.WHATSAPP_APP_SECRET)
    if (!check.ok) return check
    let payload
    try { payload = JSON.parse(rawBuffer.toString('utf8')) } catch { return { ok: false, status: 400, error: 'Invalid JSON payload.' } }

    const outcomes = []
    for (const entry of payload?.entry || []) {
      for (const change of entry?.changes || []) {
        for (const st of change?.value?.statuses || []) {
          if (!st?.id || !st?.status) continue
          const tsIso = st.timestamp ? new Date(Number(st.timestamp) * 1000).toISOString() : new Date().toISOString()
          const dedupeKey = `wa:${st.id}:${st.status}:${st.timestamp || ''}`
          outcomes.push(applyStatusUpdate({
            provider: 'whatsapp_cloud',
            dedupeKey,
            messageId: String(st.id),
            rawStatus: String(st.status),
            eventTimestamp: tsIso,
          }))
        }
      }
    }
    return { ok: true, status: 200, outcomes }
  }

  function handleResendWebhookPost(rawBuffer, headers) {
    const check = verifyResendWebhookSignature(rawBuffer, headers, env.RESEND_WEBHOOK_SECRET)
    if (!check.ok) return check
    let payload
    try { payload = JSON.parse(rawBuffer.toString('utf8')) } catch { return { ok: false, status: 400, error: 'Invalid JSON payload.' } }

    const msgId = payload?.data?.email_id || payload?.data?.id
    const eventType = payload?.type || ''
    if (!msgId || !eventType) {
      return { ok: true, status: 200, outcome: 'ignored' }
    }
    const outcome = applyStatusUpdate({
      provider: 'resend',
      dedupeKey: `resend:${check.svixId}`,
      messageId: String(msgId),
      rawStatus: String(eventType),
      eventTimestamp: payload?.created_at || new Date().toISOString(),
    })
    return { ok: true, status: 200, outcome }
  }

  // ---- Admin API Views & Actions ----

  function listNotifications({ status, channel, eventType, q } = {}, { revealFullRecipient = false } = {}) {
    const clauses = []
    const params = []
    if (status) { clauses.push('n.status = ?'); params.push(status) }
    if (channel) { clauses.push('n.channel = ?'); params.push(channel) }
    if (eventType) { clauses.push('n.event_type = ?'); params.push(eventType) }
    if (q && String(q).trim()) {
      const like = `%${String(q).trim()}%`
      clauses.push('(a.booking_reference LIKE ? OR n.event_type LIKE ? OR n.provider_message_id LIKE ?)')
      params.push(like, like, like)
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const rows = db.prepare(`
      SELECT n.*, a.booking_reference
      FROM notification_outbox n
      LEFT JOIN appointments a ON a.id = n.appointment_id
      ${where}
      ORDER BY n.created_at DESC
      LIMIT 200
    `).all(...params)

    const countsRows = db.prepare('SELECT status, COUNT(*) as c FROM notification_outbox GROUP BY status').all()
    const counts = Object.fromEntries(countsRows.map((r) => [r.status, r.c]))

    return {
      ok: true,
      status: 200,
      counts,
      notifications: rows.map((r) => ({
        id: r.id,
        appointmentId: r.appointment_id,
        bookingReference: r.booking_reference || null,
        enquiryId: r.enquiry_id,
        eventType: r.event_type,
        channel: r.channel,
        recipientRole: r.recipient_role,
        recipientMasked: revealFullRecipient ? r.recipient_address : maskRecipient(r.channel, r.recipient_address),
        templateId: r.template_id,
        status: r.status,
        provider: r.provider,
        providerMessageId: r.provider_message_id,
        scheduledFor: r.scheduled_for,
        attemptCount: r.attempt_count,
        maxAttempts: r.max_attempts,
        lastAttemptAt: r.last_attempt_at,
        nextRetryAt: r.next_retry_at,
        failureCategory: r.failure_category,
        failureMessage: r.failure_message,
        retryable: Boolean(r.retryable),
        deliveredAt: r.delivered_at,
        createdAt: r.created_at,
      })),
    }
  }

  function retryNotification(id) {
    const row = db.prepare('SELECT * FROM notification_outbox WHERE id = ?').get(id)
    if (!row) return { ok: false, status: 404, error: 'Notification not found.' }
    if (!['Failed', 'Pending'].includes(row.status)) {
      return { ok: false, status: 409, error: `Cannot retry notification with status ${row.status}.` }
    }
    const nowIso = new Date().toISOString()
    db.prepare(`
      UPDATE notification_outbox
      SET status = 'Pending', retryable = 1, next_retry_at = ?, scheduled_for = ?,
          max_attempts = CASE WHEN attempt_count >= max_attempts THEN attempt_count + 1 ELSE max_attempts END,
          locked_at = NULL, locked_by = NULL, updated_at = ?
      WHERE id = ?
    `).run(nowIso, nowIso, nowIso, id)
    return { ok: true, status: 200, id }
  }

  function cancelNotification(id) {
    const row = db.prepare('SELECT * FROM notification_outbox WHERE id = ?').get(id)
    if (!row) return { ok: false, status: 404, error: 'Notification not found.' }
    if (!['Pending', 'Scheduled', 'Failed'].includes(row.status)) {
      return { ok: false, status: 409, error: `Cannot cancel notification with status ${row.status}.` }
    }
    db.prepare("UPDATE notification_outbox SET status = 'Cancelled', failure_message = 'Cancelled by admin.', locked_at = NULL, locked_by = NULL, updated_at = ? WHERE id = ?")
      .run(new Date().toISOString(), id)
    return { ok: true, status: 200, id }
  }

  async function getProviderStatus({ liveCheck = false } = {}) {
    const settings = getSettings()
    const waCfg = isWhatsAppConfigured(env)
    const emCfg = isResendConfigured(env)
    const waWebhookSet = Boolean(env.WHATSAPP_APP_SECRET && env.WHATSAPP_WEBHOOK_VERIFY_TOKEN)
    const emWebhookSet = Boolean(env.RESEND_WEBHOOK_SECRET)
    const cronSet = Boolean(env.CRON_SECRET && env.CRON_SECRET.trim().length >= 24)

    const emailProbe = liveCheck
      ? await probeEmailProvider({ env, fetchImpl })
      : {
          status: !emCfg.hasKey && !emCfg.hasFrom ? 'Disconnected' : (emCfg.configured ? 'Verification Required' : 'Incomplete'),
          senderVerification: !emCfg.hasKey && !emCfg.hasFrom ? 'Disconnected' : 'Verification Required',
          detail: emCfg.configured ? 'Credentials detected; click Verify live status to confirm domain verification with Resend.' : 'Set RESEND_API_KEY and RESEND_FROM_EMAIL.',
        }

    const waProbe = liveCheck
      ? await probeWhatsAppProvider({ env, fetchImpl })
      : {
          status: !waCfg.hasToken && !waCfg.hasPhoneId ? 'Disconnected' : (waCfg.configured ? 'Verification Required' : 'Incomplete'),
          senderVerification: !waCfg.hasToken && !waCfg.hasPhoneId ? 'Disconnected' : 'Verification Required',
          detail: waCfg.configured ? 'Credentials detected; click Verify live status to confirm phone number line with Meta.' : 'Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID.',
        }

    const templateStatus = TEMPLATE_INVENTORY.map((t) => ({
      ...t,
      whatsappTemplateConfigured: Boolean(resolveWhatsAppTemplateConfig(t.id, env)),
    }))

    return {
      ok: true,
      status: 200,
      liveChecked: liveCheck,
      providers: {
        email: { name: 'Resend', ...emailProbe, webhookConfigured: emWebhookSet },
        whatsapp: { name: 'Meta WhatsApp Business Cloud API', ...waProbe, webhookConfigured: waWebhookSet },
        worker: { status: cronSet ? 'Configured' : 'Incomplete', detail: cronSet ? 'CRON_SECRET configured for POST /api/jobs/notifications/process.' : 'Set CRON_SECRET (>= 24 chars) to enable authenticated cron triggering.' },
        reminders: { status: settings.remindersEnabled ? 'Configured' : 'Disconnected', detail: `Hours before: ${settings.reminderHoursBefore}h · Confirmed only: ${settings.reminderRequireConfirmed ? 'Yes' : 'No'}` },
      },
      templates: templateStatus,
      settings,
    }
  }

  return {
    getSettings,
    updateSettings,
    getPublicWhatsAppEnquiry,
    enqueueAppointmentEvent,
    enqueueEnquiryEvent,
    scheduleReminderForAppointment,
    cancelPendingReminders,
    processDueNotifications,
    handleWhatsAppWebhookGet,
    handleWhatsAppWebhookPost,
    handleResendWebhookPost,
    listNotifications,
    retryNotification,
    cancelNotification,
    getProviderStatus,
  }
}
