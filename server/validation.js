import { isValidIsoDate, isValidPhoneNumber } from '../src/utils/validation.js'
import { resolveCollection, resolveProducts } from './catalogue.js'
import { normalizePhone } from './security.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const IDEMPOTENCY_RE = /^[A-Za-z0-9._:-]{8,128}$/

export const APPOINTMENT_STATUSES = [
  'Pending',
  'Confirmed',
  'Rescheduled',
  'Cancelled',
  'Completed',
  'No Show',
]

export const ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Rescheduled', 'Cancelled'],
  Confirmed: ['Rescheduled', 'Cancelled', 'Completed', 'No Show'],
  Rescheduled: ['Confirmed', 'Rescheduled', 'Cancelled', 'Completed', 'No Show'],
  Cancelled: [],
  Completed: [],
  'No Show': [],
}

export function getTodayInTimezone(timezone = 'Asia/Kolkata') {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date())
    const y = parts.find((p) => p.type === 'year')?.value
    const m = parts.find((p) => p.type === 'month')?.value
    const d = parts.find((p) => p.type === 'day')?.value
    return `${y}-${m}-${d}`
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

export function collapseText(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ')
}

export function normalizeNote(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim()
}

export function validateIdempotencyKey(raw) {
  if (!raw) return null
  const val = String(raw).trim()
  return IDEMPOTENCY_RE.test(val) ? val : null
}

/**
 * Validates and normalizes a public appointment request payload.
 * Rejects unknown fields silently via explicit allow-listing and rejects invalid values with 400 field errors.
 */
export function validateAppointmentPayload(payload, config, resolvers = {}) {
  const resolveCol = resolvers.resolveCollection || resolveCollection
  const resolveProds = resolvers.resolveProducts || resolveProducts
  const errors = {}
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { isValid: false, errors: { form: 'Request body must be a JSON object.' } }
  }

  const name = collapseText(payload.name)
  const phoneRaw = collapseText(payload.phone)
  const email = collapseText(payload.email).toLowerCase()
  const occasion = collapseText(payload.occasion)
  const preferredDate = collapseText(payload.preferredDate || payload.date)
  const timeSlot = collapseText(payload.timeSlot)
  const note = normalizeNote(payload.note)
  const marketingConsent = payload.marketingConsent === true
  const rawCollection = collapseText(payload.collectionSlug || payload.collection)
  const rawProducts = Array.isArray(payload.productSlugs) ? payload.productSlugs : []

  if (!name) errors.name = 'Please enter your full name.'
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters.'
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.'

  if (!phoneRaw) errors.phone = 'Please enter your phone number.'
  else if (!isValidPhoneNumber(phoneRaw)) errors.phone = 'Enter a valid phone number (7–15 digits; country code optional).'

  if (email && (!EMAIL_RE.test(email) || email.length > 160)) {
    errors.email = 'Enter a valid email address or leave this field blank.'
  }

  if (!occasion) errors.occasion = 'Please share the occasion.'
  else if (occasion.length < 2) errors.occasion = 'Occasion must be at least 2 characters.'
  else if (occasion.length > 100) errors.occasion = 'Occasion must be 100 characters or fewer.'

  const tz = config?.timezone || 'Asia/Kolkata'
  const today = getTodayInTimezone(tz)
  if (!preferredDate) errors.date = 'Please choose a preferred date.'
  else if (!isValidIsoDate(preferredDate)) errors.date = 'Please enter a valid calendar date.'
  else if (preferredDate < today) errors.date = 'Please choose today or a future date.'
  else if (config?.advanceWindowDays) {
    const diffDays = Math.round((Date.parse(`${preferredDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
    if (diffDays > config.advanceWindowDays) {
      errors.date = `Please choose a date within the next ${config.advanceWindowDays} days.`
    }
  }

  if (timeSlot && !TIME_RE.test(timeSlot)) {
    errors.timeSlot = 'Selected time slot format is invalid.'
  }

  if (config?.isLiveSlotsConfigured && !timeSlot) {
    errors.timeSlot = 'Please select an available time slot.'
  }
  if (!config?.isLiveSlotsConfigured && timeSlot) {
    errors.timeSlot = 'Time slot selection is not enabled yet. Submit a preferred date instead.'
  }

  let collection = null
  if (rawCollection) {
    collection = resolveCol(rawCollection)
    if (!collection) errors.collection = 'Selected collection is not recognized.'
  }

  const productResult = resolveProds(rawProducts)
  if (productResult.invalid.length > 0) {
    errors.productSlugs = 'One or more selected designs are not recognized.'
  }
  if (productResult.valid.length > 20) {
    errors.productSlugs = 'Please select 20 or fewer designs per request.'
  }

  if (note.length > 1000) {
    errors.note = 'Notes must be 1,000 characters or fewer.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      name,
      phoneRaw,
      phoneNormalized: normalizePhone(phoneRaw),
      email: email || null,
      occasion,
      preferredDate,
      timeSlot: config?.isLiveSlotsConfigured ? timeSlot : null,
      timezone: tz,
      collectionSlug: collection?.slug || null,
      collectionTitle: collection?.title || null,
      productSlugs: productResult.valid.map((p) => p.slug),
      products: productResult.valid,
      note: note || null,
      marketingConsent,
    },
  }
}

export function validateAvailabilityPatch(payload) {
  const errors = {}
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { isValid: false, errors: { form: 'Request body must be a JSON object.' } }
  }
  const out = {}
  if ('isLiveSlotsConfigured' in payload) out.is_live_slots_configured = payload.isLiveSlotsConfigured ? 1 : 0
  if ('timezone' in payload) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: String(payload.timezone) })
      out.timezone = String(payload.timezone)
    } catch {
      errors.timezone = 'Invalid IANA timezone.'
    }
  }
  if ('workingDays' in payload) {
    if (!Array.isArray(payload.workingDays) || payload.workingDays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
      errors.workingDays = 'workingDays must be an array of integers 0–6.'
    } else {
      out.working_days_json = JSON.stringify([...new Set(payload.workingDays)].sort())
    }
  }
  if ('openTime' in payload) {
    if (!TIME_RE.test(String(payload.openTime))) errors.openTime = 'Invalid openTime (HH:MM).'
    else out.open_time = String(payload.openTime)
  }
  if ('closeTime' in payload) {
    if (!TIME_RE.test(String(payload.closeTime))) errors.closeTime = 'Invalid closeTime (HH:MM).'
    else out.close_time = String(payload.closeTime)
  }
  if ('slotIntervalMinutes' in payload) {
    const v = Number(payload.slotIntervalMinutes)
    if (!Number.isInteger(v) || v < 15 || v > 240) errors.slotIntervalMinutes = 'Must be 15–240 minutes.'
    else out.slot_interval_minutes = v
  }
  if ('durationMinutes' in payload) {
    const v = Number(payload.durationMinutes)
    if (!Number.isInteger(v) || v < 15 || v > 240) errors.durationMinutes = 'Must be 15–240 minutes.'
    else out.duration_minutes = v
  }
  if ('slotCapacity' in payload) {
    const v = Number(payload.slotCapacity)
    if (!Number.isInteger(v) || v < 1 || v > 20) errors.slotCapacity = 'Must be 1–20.'
    else out.slot_capacity = v
  }
  if ('bufferMinutes' in payload) {
    const v = Number(payload.bufferMinutes)
    if (!Number.isInteger(v) || v < 0 || v > 120) errors.bufferMinutes = 'Must be 0–120.'
    else out.buffer_minutes = v
  }
  if ('advanceWindowDays' in payload) {
    const v = Number(payload.advanceWindowDays)
    if (!Number.isInteger(v) || v < 1 || v > 365) errors.advanceWindowDays = 'Must be 1–365.'
    else out.advance_window_days = v
  }
  if ('minNoticeHours' in payload) {
    const v = Number(payload.minNoticeHours)
    if (!Number.isInteger(v) || v < 0 || v > 720) errors.minNoticeHours = 'Must be 0–720.'
    else out.min_notice_hours = v
  }
  if ('pendingReservesCapacity' in payload) out.pending_reserves_capacity = payload.pendingReservesCapacity ? 1 : 0
  if ('blockedDates' in payload) {
    if (!Array.isArray(payload.blockedDates) || payload.blockedDates.some((d) => !isValidIsoDate(String(d)))) {
      errors.blockedDates = 'blockedDates must be YYYY-MM-DD strings.'
    } else {
      out.blocked_dates_json = JSON.stringify([...new Set(payload.blockedDates)].sort())
    }
  }
  if ('holidays' in payload) {
    if (!Array.isArray(payload.holidays) || payload.holidays.some((d) => !isValidIsoDate(String(d)))) {
      errors.holidays = 'holidays must be YYYY-MM-DD strings.'
    } else {
      out.holidays_json = JSON.stringify([...new Set(payload.holidays)].sort())
    }
  }
  return { isValid: Object.keys(errors).length === 0, errors, patch: out }
}
