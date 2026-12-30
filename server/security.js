import crypto from 'node:crypto'

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function generateBookingReference(dateStr) {
  const datePart = String(dateStr || '').replace(/-/g, '').slice(0, 8) || new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const bytes = crypto.randomBytes(6)
  let suffix = ''
  for (let i = 0; i < 6; i++) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length]
  }
  return `PLS-${datePart}-${suffix}`
}

export function generateLookupToken() {
  return crypto.randomBytes(24).toString('base64url')
}

export function hashSecret(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex')
}

export function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'))
  } catch {
    return false
  }
}

export function safeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function normalizePhone(raw) {
  const trimmed = String(raw || '').trim()
  const hasPlus = trimmed.startsWith('+')
  const digits = trimmed.replace(/\D/g, '')
  return hasPlus ? `+${digits}` : digits
}

export function maskPhone(normalized) {
  const str = String(normalized || '')
  if (str.length <= 4) return '••••'
  const prefix = str.startsWith('+') ? str.slice(0, 3) : ''
  const tail = str.slice(-4)
  return `${prefix} ••••••${tail}`.trim()
}

export function createRateLimiter({ windowMs = 15 * 60 * 1000, maxRequests = 30 } = {}) {
  const buckets = new Map()
  return {
    check(key) {
      const now = Date.now()
      const entry = buckets.get(key)
      if (!entry || now >= entry.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + windowMs })
        if (buckets.size > 5000) {
          for (const [k, v] of buckets) {
            if (now >= v.resetAt) buckets.delete(k)
          }
        }
        return { allowed: true, retryAfterSec: 0 }
      }
      if (entry.count >= maxRequests) {
        return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) }
      }
      entry.count += 1
      return { allowed: true, retryAfterSec: 0 }
    },
  }
}

/**
 * Verifies admin Authorization Bearer token against env APPOINTMENT_ADMIN_TOKEN.
 * Fails closed: returns 503 if token env var is unset or too short (< 24 chars).
 */
export function verifyAdminAuth(authHeader, envToken = process.env.APPOINTMENT_ADMIN_TOKEN) {
  if (!envToken || envToken.trim().length < 24) {
    return { ok: false, status: 503, error: 'Admin authorization is not configured on this server.' }
  }
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing or invalid authorization header.' }
  }
  const provided = authHeader.slice(7).trim()
  if (!safeEqualString(provided, envToken.trim())) {
    return { ok: false, status: 401, error: 'Unauthorized.' }
  }
  return { ok: true, status: 200 }
}
