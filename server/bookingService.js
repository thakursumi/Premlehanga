import crypto from 'node:crypto'
import { isValidIsoDate } from '../src/utils/validation.js'
import { resolveCollection as resolveStaticCollection, resolveProducts as resolveStaticProducts } from './catalogue.js'
import {
  generateBookingReference,
  generateLookupToken,
  hashSecret,
  maskPhone,
  normalizePhone,
  safeEqualHex,
} from './security.js'
import {
  ALLOWED_TRANSITIONS,
  APPOINTMENT_STATUSES,
  collapseText,
  getTodayInTimezone,
  validateAppointmentPayload,
  validateAvailabilityPatch,
  validateIdempotencyKey,
} from './validation.js'

function parseJsonArray(raw, fallback = []) {
  try {
    const parsed = JSON.parse(raw || '[]')
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function toPublicConfig(row) {
  return {
    isLiveSlotsConfigured: Boolean(row.is_live_slots_configured),
    mode: row.is_live_slots_configured ? 'live_slots' : 'preferred_date',
    timezone: row.timezone,
    workingDays: parseJsonArray(row.working_days_json, [1, 2, 3, 4, 5, 6]),
    openTime: row.open_time,
    closeTime: row.close_time,
    slotIntervalMinutes: row.slot_interval_minutes,
    durationMinutes: row.duration_minutes,
    slotCapacity: row.slot_capacity,
    bufferMinutes: row.buffer_minutes,
    advanceWindowDays: row.advance_window_days,
    minNoticeHours: row.min_notice_hours,
    pendingReservesCapacity: Boolean(row.pending_reserves_capacity),
    blockedDates: parseJsonArray(row.blocked_dates_json, []),
    holidays: parseJsonArray(row.holidays_json, []),
    updatedAt: row.updated_at,
  }
}

function parseMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}

function formatMinutes(total) {
  const h = String(Math.floor(total / 60)).padStart(2, '0')
  const m = String(total % 60).padStart(2, '0')
  return `${h}:${m}`
}

function generateSlotTimes(config) {
  const start = parseMinutes(config.openTime)
  const end = parseMinutes(config.closeTime)
  const step = Math.max(15, config.slotIntervalMinutes + config.bufferMinutes)
  const slots = []
  for (let t = start; t + config.durationMinutes <= end; t += step) {
    slots.push(formatMinutes(t))
  }
  return slots
}

function toPublicAppointment(row, resolveProds, { includeProducts = true } = {}) {
  const slugs = parseJsonArray(row.product_slugs_json, [])
  const resolved = includeProducts ? resolveProds(slugs).valid : []
  return {
    bookingReference: row.booking_reference,
    status: row.status,
    preferredDate: row.preferred_date,
    timeSlot: row.time_slot || null,
    timezone: row.timezone,
    occasion: row.occasion,
    collectionSlug: row.collection_slug || null,
    collectionTitle: row.collection_title || null,
    products: resolved,
    phoneMasked: maskPhone(row.phone_normalized),
    hasEmail: Boolean(row.email),
    customerNote: row.customer_note || null,
    cancellationReason: row.cancellation_reason || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function toAdminAppointment(row, resolveProds, history = [], notifications = []) {
  const slugs = parseJsonArray(row.product_slugs_json, [])
  return {
    id: row.id,
    bookingReference: row.booking_reference,
    customerName: row.customer_name,
    phoneRaw: row.phone_raw,
    phoneNormalized: row.phone_normalized,
    email: row.email,
    preferredDate: row.preferred_date,
    timeSlot: row.time_slot,
    timezone: row.timezone,
    occasion: row.occasion,
    collectionSlug: row.collection_slug,
    collectionTitle: row.collection_title,
    products: resolveProds(slugs).valid,
    customerNote: row.customer_note,
    internalNote: row.internal_note || null,
    marketingConsent: Boolean(row.marketing_consent),
    status: row.status,
    cancellationReason: row.cancellation_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    history,
    notifications,
  }
}

export function createBookingService(db, { notifications } = {}) {
  function resolveDbCollection(input) {
    if (!input || typeof input !== 'string') return null
    const trimmed = input.trim().toLowerCase()
    if (!trimmed) return null
    const row = db.prepare(`
      SELECT slug, title, is_published FROM collections
      WHERE LOWER(slug) = ? OR LOWER(title) = ?
      LIMIT 1
    `).get(trimmed, trimmed)
    if (row) return row.is_published ? { slug: row.slug, title: row.title } : null
    const count = db.prepare('SELECT COUNT(*) as c FROM collections').get().c
    return count === 0 ? resolveStaticCollection(trimmed) : null
  }

  function resolveDbProducts(slugs, { publishedOnly = true } = {}) {
    if (!Array.isArray(slugs)) return { valid: [], invalid: [] }
    const seen = new Set()
    const valid = []
    const invalid = []
    const stmt = publishedOnly
      ? db.prepare(`
          SELECT p.slug, p.title, p.collection_slug as collection, p.category
          FROM products p
          JOIN collections c ON c.slug = p.collection_slug
          WHERE p.slug = ? AND p.status = 'published' AND c.is_published = 1
        `)
      : db.prepare(`
          SELECT slug, title, collection_slug as collection, category
          FROM products WHERE slug = ?
        `)

    for (const raw of slugs) {
      if (typeof raw !== 'string') {
        invalid.push(String(raw))
        continue
      }
      const slug = raw.trim()
      if (!slug || seen.has(slug)) continue
      seen.add(slug)
      const row = stmt.get(slug)
      if (row) valid.push(row)
      else {
        // Fallback only for historical display lookups, never for new public bookings when unpublished in DB
        if (!publishedOnly) {
          const fallback = resolveStaticProducts([slug]).valid[0]
          if (fallback) { valid.push(fallback); continue }
        }
        invalid.push(slug)
      }
    }
    return { valid, invalid }
  }

  const resolveForHistory = (slugs) => resolveDbProducts(slugs, { publishedOnly: false })

  function getConfig() {
    const row = db.prepare('SELECT * FROM availability_config WHERE id = 1').get()
    return toPublicConfig(row)
  }

  function getActiveStatuses(config) {
    return config.pendingReservesCapacity
      ? ['Pending', 'Confirmed', 'Rescheduled']
      : ['Confirmed', 'Rescheduled']
  }

  function getAvailabilityForDate(dateStr) {
    const config = getConfig()
    if (!config.isLiveSlotsConfigured) {
      return {
        isLiveSlotsConfigured: false,
        mode: 'preferred_date',
        timezone: config.timezone,
        advanceWindowDays: config.advanceWindowDays,
        minNoticeHours: config.minNoticeHours,
        message: 'Studio working hours are awaiting confirmation. Please choose a preferred date and the studio will confirm timing directly.',
        slots: [],
      }
    }

    if (!dateStr || !isValidIsoDate(dateStr)) {
      return {
        isLiveSlotsConfigured: true,
        mode: 'live_slots',
        timezone: config.timezone,
        advanceWindowDays: config.advanceWindowDays,
        minNoticeHours: config.minNoticeHours,
        workingDays: config.workingDays,
        blockedDates: [...new Set([...config.blockedDates, ...config.holidays])].sort(),
        slots: [],
      }
    }

    const today = getTodayInTimezone(config.timezone)
    const dayOfWeek = new Date(`${dateStr}T12:00:00Z`).getUTCDay()
    const isBlocked = config.blockedDates.includes(dateStr) || config.holidays.includes(dateStr)
    const isWorkingDay = config.workingDays.includes(dayOfWeek)
    const diffDays = Math.round((Date.parse(`${dateStr}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
    const outOfWindow = dateStr < today || diffDays > config.advanceWindowDays

    if (outOfWindow || isBlocked || !isWorkingDay) {
      return {
        isLiveSlotsConfigured: true,
        mode: 'live_slots',
        date: dateStr,
        timezone: config.timezone,
        isDateAvailable: false,
        reason: outOfWindow ? 'outside_window' : (isBlocked ? 'blocked_date' : 'closed_day'),
        slots: [],
      }
    }

    const activeStatuses = getActiveStatuses(config)
    const placeholders = activeStatuses.map(() => '?').join(', ')
    const counts = db.prepare(`
      SELECT time_slot, COUNT(*) as booked
      FROM appointments
      WHERE preferred_date = ? AND status IN (${placeholders}) AND time_slot IS NOT NULL
      GROUP BY time_slot
    `).all(dateStr, ...activeStatuses)
    const bookedMap = new Map(counts.map((c) => [c.time_slot, c.booked]))

    const slots = generateSlotTimes(config).map((time) => {
      const booked = bookedMap.get(time) || 0
      const remaining = Math.max(0, config.slotCapacity - booked)
      return {
        time,
        capacity: config.slotCapacity,
        booked,
        remaining,
        available: remaining > 0,
      }
    })

    return {
      isLiveSlotsConfigured: true,
      mode: 'live_slots',
      date: dateStr,
      timezone: config.timezone,
      durationMinutes: config.durationMinutes,
      pendingReservesCapacity: config.pendingReservesCapacity,
      isDateAvailable: slots.some((s) => s.available),
      slots,
    }
  }

  function recordNotification(appointmentId, eventType, summary) {
    const now = new Date().toISOString()
    const stmt = db.prepare(`
      INSERT INTO notification_events (appointment_id, event_type, channel, status, payload_summary, created_at)
      VALUES (?, ?, ?, 'pending_provider', ?, ?)
    `)
    stmt.run(appointmentId, eventType, 'whatsapp', summary, now)
    stmt.run(appointmentId, eventType, 'email', summary, now)
  }

  function createAppointment(payload, idempotencyKeyRaw) {
    const idempotencyKey = validateIdempotencyKey(idempotencyKeyRaw)
    const config = getConfig()
    const validation = validateAppointmentPayload(payload, config, {
      resolveCollection: resolveDbCollection,
      resolveProducts: (slugs) => resolveDbProducts(slugs, { publishedOnly: true }),
    })
    if (!validation.isValid) {
      return { ok: false, status: 400, error: 'Validation failed.', fields: validation.errors }
    }
    const data = validation.normalized

    // Atomic BEGIN IMMEDIATE transaction protects idempotency & slot capacity under concurrency
    const tx = db.transaction(() => {
      if (idempotencyKey) {
        const existing = db.prepare('SELECT * FROM appointments WHERE idempotency_key = ?').get(idempotencyKey)
        if (existing) {
          return {
            ok: true,
            status: 200,
            idempotentReplay: true,
            appointment: toPublicAppointment(existing, resolveForHistory),
            notificationStatus: 'pending_provider',
          }
        }
      }

      if (config.isLiveSlotsConfigured) {
        const avail = getAvailabilityForDate(data.preferredDate)
        if (!avail.isDateAvailable) {
          return {
            ok: false,
            status: 409,
            error: 'The selected date is not available. Please choose another date.',
            code: 'DATE_UNAVAILABLE',
          }
        }
        const slot = avail.slots.find((s) => s.time === data.timeSlot)
        if (!slot) {
          return {
            ok: false,
            status: 400,
            error: 'Selected time slot is not offered on this date.',
            fields: { timeSlot: 'Choose one of the listed available times.' },
          }
        }
        if (!slot.available) {
          return {
            ok: false,
            status: 409,
            error: 'That time slot was just filled. Please pick another available time.',
            code: 'SLOT_FULL',
            updatedAvailability: avail,
          }
        }
      }

      const id = crypto.randomUUID()
      const lookupToken = generateLookupToken()
      const lookupTokenHash = hashSecret(lookupToken)
      const now = new Date().toISOString()

      let bookingReference = generateBookingReference(data.preferredDate)
      let attempts = 0
      while (attempts < 5) {
        const collision = db.prepare('SELECT 1 FROM appointments WHERE booking_reference = ?').get(bookingReference)
        if (!collision) break
        bookingReference = generateBookingReference(data.preferredDate)
        attempts += 1
      }

      db.prepare(`
        INSERT INTO appointments (
          id, booking_reference, lookup_token_hash, idempotency_key,
          customer_name, phone_raw, phone_normalized, email,
          preferred_date, time_slot, timezone, occasion,
          collection_slug, collection_title, product_slugs_json,
          customer_note, marketing_consent, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)
      `).run(
        id,
        bookingReference,
        lookupTokenHash,
        idempotencyKey,
        data.name,
        data.phoneRaw,
        data.phoneNormalized,
        data.email,
        data.preferredDate,
        data.timeSlot,
        data.timezone,
        data.occasion,
        data.collectionSlug,
        data.collectionTitle,
        JSON.stringify(data.productSlugs),
        data.note,
        data.marketingConsent ? 1 : 0,
        now,
        now,
      )

      db.prepare(`
        INSERT INTO appointment_status_history (appointment_id, previous_status, new_status, actor, reason, created_at)
        VALUES (?, NULL, 'Pending', 'customer_web', 'Appointment request submitted', ?)
      `).run(id, now)

      recordNotification(
        id,
        'request_received',
        `ref=${bookingReference} date=${data.preferredDate} products=${data.productSlugs.length}`,
      )

      const inserted = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id)
      return {
        ok: true,
        status: 201,
        idempotentReplay: false,
        lookupToken,
        insertedRow: inserted,
        appointment: toPublicAppointment(inserted, resolveForHistory),
        notificationStatus: 'pending_provider',
      }
    })

    const res = tx.immediate()
    if (res.ok && !res.idempotentReplay && res.insertedRow) {
      notifications?.enqueueAppointmentEvent('appointment_request_received', res.insertedRow)
      delete res.insertedRow
    }
    return res
  }

  function verifyCustomerAccess(payload) {
    const ref = collapseText(payload?.bookingReference).toUpperCase()
    const lookupToken = String(payload?.lookupToken || '').trim()
    const phone = normalizePhone(payload?.phone || '')

    if (!ref) return { ok: false, status: 400, error: 'Please enter your booking reference.' }
    if (!lookupToken && !phone) {
      return { ok: false, status: 400, error: 'Enter the phone number or lookup token used for this request.' }
    }

    const row = db.prepare('SELECT * FROM appointments WHERE booking_reference = ?').get(ref)
    if (!row) return { ok: false, status: 404, error: 'No matching appointment request found.' }

    let authorized = false
    if (lookupToken) {
      authorized = safeEqualHex(hashSecret(lookupToken), row.lookup_token_hash)
    } else if (phone) {
      const storedDigits = row.phone_normalized.replace(/\D/g, '')
      const inputDigits = phone.replace(/\D/g, '')
      authorized = storedDigits.length >= 7 && storedDigits === inputDigits
    }

    if (!authorized) {
      return { ok: false, status: 404, error: 'No matching appointment request found.' }
    }
    return { ok: true, row }
  }

  function lookupAppointment(payload) {
    const auth = verifyCustomerAccess(payload)
    if (!auth.ok) return auth
    const historyCount = db.prepare('SELECT COUNT(*) as c FROM appointment_status_history WHERE appointment_id = ?').get(auth.row.id).c
    return {
      ok: true,
      status: 200,
      appointment: toPublicAppointment(auth.row, resolveForHistory),
      historyCount,
    }
  }

  function cancelAppointment(payload) {
    const auth = verifyCustomerAccess(payload)
    if (!auth.ok) return auth
    const row = auth.row
    if (!ALLOWED_TRANSITIONS[row.status]?.includes('Cancelled')) {
      return { ok: false, status: 409, error: `Cannot cancel an appointment with status ${row.status}.` }
    }
    const reason = collapseText(payload?.reason || 'Customer requested cancellation').slice(0, 300)
    const now = new Date().toISOString()

    const tx = db.transaction(() => {
      db.prepare(`
        UPDATE appointments
        SET status = 'Cancelled', cancellation_reason = ?, updated_at = ?
        WHERE id = ?
      `).run(reason, now, row.id)

      db.prepare(`
        INSERT INTO appointment_status_history (appointment_id, previous_status, new_status, actor, reason, created_at)
        VALUES (?, ?, 'Cancelled', 'customer_web', ?, ?)
      `).run(row.id, row.status, reason, now)

      recordNotification(row.id, 'cancelled', `ref=${row.booking_reference}`)
    })
    tx.immediate()

    const updated = db.prepare('SELECT * FROM appointments WHERE id = ?').get(row.id)
    notifications?.enqueueAppointmentEvent('appointment_cancelled', updated, { reason })
    return { ok: true, status: 200, appointment: toPublicAppointment(updated, resolveForHistory) }
  }

  function rescheduleAppointment(payload) {
    const auth = verifyCustomerAccess(payload)
    if (!auth.ok) return auth
    const row = auth.row
    if (!ALLOWED_TRANSITIONS[row.status]?.includes('Rescheduled')) {
      return { ok: false, status: 409, error: `Cannot reschedule an appointment with status ${row.status}.` }
    }

    const config = getConfig()
    const newDate = collapseText(payload?.preferredDate || payload?.date)
    const newTimeSlot = collapseText(payload?.timeSlot)
    const today = getTodayInTimezone(config.timezone)

    if (!newDate || !isValidIsoDate(newDate) || newDate < today) {
      return { ok: false, status: 400, error: 'Please select a valid future date.', fields: { date: 'Invalid or past date.' } }
    }

    const tx = db.transaction(() => {
      if (config.isLiveSlotsConfigured) {
        const avail = getAvailabilityForDate(newDate)
        const slot = avail.slots.find((s) => s.time === newTimeSlot)
        if (!slot || !slot.available) {
          return { ok: false, status: 409, error: 'Selected date or time slot is not available.', code: 'SLOT_FULL' }
        }
      }

      const now = new Date().toISOString()
      const reason = collapseText(payload?.reason || `Rescheduled from ${row.preferred_date} to ${newDate}`).slice(0, 300)
      db.prepare(`
        UPDATE appointments
        SET preferred_date = ?, time_slot = ?, status = 'Rescheduled', updated_at = ?
        WHERE id = ?
      `).run(newDate, config.isLiveSlotsConfigured ? newTimeSlot : null, now, row.id)

      db.prepare(`
        INSERT INTO appointment_status_history (appointment_id, previous_status, new_status, actor, reason, created_at)
        VALUES (?, ?, 'Rescheduled', 'customer_web', ?, ?)
      `).run(row.id, row.status, reason, now)

      recordNotification(row.id, 'rescheduled', `ref=${row.booking_reference} newDate=${newDate}`)
      const updated = db.prepare('SELECT * FROM appointments WHERE id = ?').get(row.id)
      return { ok: true, status: 200, updatedRow: updated, appointment: toPublicAppointment(updated, resolveForHistory) }
    })

    const res = tx.immediate()
    if (res.ok && res.updatedRow) {
      notifications?.enqueueAppointmentEvent('appointment_rescheduled', res.updatedRow, {
        reason: `Rescheduled from ${row.preferred_date} to ${newDate}`,
        dedupeSuffix: `${newDate}_${newTimeSlot || 'flex'}_${res.updatedRow.updated_at}`,
      })
      delete res.updatedRow
    }
    return res
  }

  // ---- Authorized Admin Operations (Phase 14 foundation) ----

  function listAppointmentsAdmin({ status, q } = {}) {
    const clauses = []
    const params = []
    if (status && APPOINTMENT_STATUSES.includes(status)) {
      clauses.push('status = ?')
      params.push(status)
    }
    if (q && collapseText(q)) {
      const like = `%${collapseText(q)}%`
      clauses.push('(booking_reference LIKE ? OR customer_name LIKE ? OR occasion LIKE ?)')
      params.push(like, like, like)
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const rows = db.prepare(`SELECT * FROM appointments ${where} ORDER BY created_at DESC LIMIT 200`).all(...params)
    const countRows = db.prepare('SELECT status, COUNT(*) as c FROM appointments GROUP BY status').all()
    const counts = Object.fromEntries(APPOINTMENT_STATUSES.map((s) => [s, 0]))
    for (const r of countRows) counts[r.status] = r.c
    return {
      ok: true,
      status: 200,
      counts,
      appointments: rows.map((row) => toAdminAppointment(row, resolveForHistory)),
    }
  }

  function getAppointmentAdmin(id) {
    const row = db.prepare('SELECT * FROM appointments WHERE id = ? OR booking_reference = ?').get(id, id)
    if (!row) return { ok: false, status: 404, error: 'Appointment not found.' }
    const history = db.prepare('SELECT * FROM appointment_status_history WHERE appointment_id = ? ORDER BY created_at ASC').all(row.id)
    const notifications = db.prepare('SELECT * FROM notification_events WHERE appointment_id = ? ORDER BY created_at ASC').all(row.id)
    return { ok: true, status: 200, appointment: toAdminAppointment(row, resolveForHistory, history, notifications) }
  }

  function updateStatusAdmin(id, payload) {
    const nextStatus = collapseText(payload?.status)
    const reason = collapseText(payload?.reason || '').slice(0, 300) || null
    if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
      return { ok: false, status: 400, error: 'Invalid appointment status.' }
    }
    const row = db.prepare('SELECT * FROM appointments WHERE id = ? OR booking_reference = ?').get(id, id)
    if (!row) return { ok: false, status: 404, error: 'Appointment not found.' }
    if (!ALLOWED_TRANSITIONS[row.status]?.includes(nextStatus)) {
      return { ok: false, status: 409, error: `Invalid transition from ${row.status} to ${nextStatus}.` }
    }

    const now = new Date().toISOString()
    const tx = db.transaction(() => {
      db.prepare('UPDATE appointments SET status = ?, cancellation_reason = CASE WHEN ? = \'Cancelled\' THEN ? ELSE cancellation_reason END, updated_at = ? WHERE id = ?')
        .run(nextStatus, nextStatus, reason, now, row.id)
      db.prepare(`
        INSERT INTO appointment_status_history (appointment_id, previous_status, new_status, actor, reason, created_at)
        VALUES (?, ?, ?, 'admin', ?, ?)
      `).run(row.id, row.status, nextStatus, reason, now)
      if (['Confirmed', 'Rescheduled', 'Cancelled'].includes(nextStatus)) {
        recordNotification(row.id, nextStatus.toLowerCase(), `ref=${row.booking_reference} status=${nextStatus}`)
      }
    })
    tx.immediate()
    const updatedRow = db.prepare('SELECT * FROM appointments WHERE id = ?').get(row.id)
    const eventMap = {
      Confirmed: 'appointment_confirmed',
      Rescheduled: 'appointment_rescheduled',
      Cancelled: 'appointment_cancelled',
    }
    if (eventMap[nextStatus]) {
      notifications?.enqueueAppointmentEvent(eventMap[nextStatus], updatedRow, {
        reason,
        dedupeSuffix: `${nextStatus}_${updatedRow.preferred_date}_${updatedRow.updated_at}`,
      })
    } else if (['Completed', 'No Show'].includes(nextStatus)) {
      notifications?.cancelPendingReminders(updatedRow.id, `Appointment marked ${nextStatus}.`)
    }
    return getAppointmentAdmin(row.id)
  }

  function updateAvailabilityAdmin(payload) {
    const check = validateAvailabilityPatch(payload)
    if (!check.isValid) return { ok: false, status: 400, error: 'Validation failed.', fields: check.errors }
    const keys = Object.keys(check.patch)
    if (keys.length === 0) return { ok: true, status: 200, availability: getConfig() }
    const assignments = keys.map((k) => `${k} = ?`).join(', ')
    const values = keys.map((k) => check.patch[k])
    db.prepare(`UPDATE availability_config SET ${assignments}, updated_at = ? WHERE id = 1`).run(...values, new Date().toISOString())
    return { ok: true, status: 200, availability: getConfig() }
  }

  return {
    getConfig,
    getAvailabilityForDate,
    createAppointment,
    lookupAppointment,
    cancelAppointment,
    rescheduleAppointment,
    listAppointmentsAdmin,
    getAppointmentAdmin,
    updateStatusAdmin,
    updateAvailabilityAdmin,
  }
}
