import { localDateInputValue } from './dates.js'

export const PHONE_PATTERN = '\\s*\\+?(?:[\\(\\) \\.\\-]*[0-9]){7,15}[\\(\\) \\.\\-]*\\s*'

export function normalizeSingleLine(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ')
}

export function normalizeNote(value) {
  return String(value ?? '').trim()
}

export function normalizePhone(value) {
  return normalizeSingleLine(value)
}

function hasBalancedParentheses(value) {
  let depth = 0
  for (const char of value) {
    if (char === '(') depth += 1
    if (char === ')') {
      depth -= 1
      if (depth < 0) return false
    }
  }
  return depth === 0
}

export function isValidPhoneNumber(value) {
  const normalized = normalizePhone(value)
  if (!normalized) return false
  if (!/^\+?[0-9()\s.-]+$/.test(normalized)) return false
  if (!hasBalancedParentheses(normalized)) return false
  const digits = normalized.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

export function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return (
    parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day
  )
}

export function normalizeEnquiryForm(form = {}) {
  return {
    name: normalizeSingleLine(form.name),
    phone: normalizePhone(form.phone),
    date: String(form.date ?? '').trim(),
    occasion: normalizeSingleLine(form.occasion),
    collection: normalizeSingleLine(form.collection),
    note: normalizeNote(form.note),
  }
}

export function validateEnquiryForm(form, today = localDateInputValue()) {
  const normalized = normalizeEnquiryForm(form)
  const errors = {}

  if (!normalized.name) {
    errors.name = 'Enter your full name.'
  } else if (normalized.name.length < 2) {
    errors.name = 'Enter at least 2 characters for your name.'
  }

  if (!normalized.phone) {
    errors.phone = 'Enter your phone number.'
  } else if (!isValidPhoneNumber(normalized.phone)) {
    errors.phone = 'Enter a valid phone number (7–15 digits; +, spaces, hyphens, dots, and parentheses allowed).'
  }

  if (!normalized.date) {
    errors.date = 'Choose a preferred viewing date.'
  } else if (!isValidIsoDate(normalized.date)) {
    errors.date = 'Enter a valid calendar date.'
  } else if (normalized.date < today) {
    errors.date = 'Choose today or a future date.'
  }

  if (!normalized.occasion) {
    errors.occasion = 'Enter the occasion for your viewing.'
  } else if (normalized.occasion.length < 2) {
    errors.occasion = 'Enter at least 2 characters for the occasion.'
  }

  return {
    normalized,
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}
