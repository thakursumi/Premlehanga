import crypto from 'node:crypto'

export const ROLES = ['owner', 'studio_manager', 'catalogue_manager', 'viewer']

export const ROLE_LABELS = {
  owner: 'Owner / Super Admin',
  studio_manager: 'Studio Manager',
  catalogue_manager: 'Catalogue Manager',
  viewer: 'Viewer (Read-only)',
}

const ROLE_PERMISSIONS = {
  owner: new Set(['*']),
  studio_manager: new Set([
    'dashboard:read',
    'appointments:read',
    'appointments:write',
    'availability:read',
    'enquiries:read',
    'enquiries:write',
    'customers:read',
    'notifications:read',
    'notifications:write',
    'products:read',
    'collections:read',
    'analytics:read',
    'exports:appointments',
  ]),
  catalogue_manager: new Set([
    'dashboard:read',
    'products:read',
    'products:write',
    'collections:read',
    'collections:write',
    'media:read',
    'media:write',
    'content:read',
    'content:write',
    'analytics:read',
    'exports:catalogue',
  ]),
  viewer: new Set([
    'dashboard:read',
    'appointments:read',
    'availability:read',
    'enquiries:read',
    'notifications:read',
    'products:read',
    'collections:read',
    'media:read',
    'analytics:read',
  ]),
}

export function hasPermission(role, permission) {
  const set = ROLE_PERMISSIONS[role]
  if (!set) return false
  return set.has('*') || set.has(permission)
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return `scrypt:${salt}:${derived}`
}

export function verifyPassword(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== 'string') return false
  const parts = storedHash.split(':')
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false
  const [, salt, hex] = parts
  try {
    const derived = crypto.scryptSync(String(password), salt, 64)
    const expected = Buffer.from(hex, 'hex')
    if (derived.length !== expected.length) return false
    return crypto.timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}

export function parseCookies(cookieHeader) {
  const map = {}
  if (!cookieHeader || typeof cookieHeader !== 'string') return map
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=')
    if (idx === -1) continue
    const k = pair.slice(0, idx).trim()
    const v = pair.slice(idx + 1).trim()
    if (k) {
      try { map[k] = decodeURIComponent(v) } catch { map[k] = v }
    }
  }
  return map
}

export function sanitizeCsvCell(value) {
  let str = String(value ?? '')
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function buildCsv(headers, rows) {
  const lines = [headers.map(sanitizeCsvCell).join(',')]
  for (const row of rows) {
    lines.push(row.map(sanitizeCsvCell).join(','))
  }
  return lines.join('\r\n') + '\r\n'
}

export function sniffImageMime(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null
  // JPEG FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: 'image/jpeg', ext: '.jpg' }
  // PNG 89 50 4E 47 0D 0A 1A 0A
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return { mime: 'image/png', ext: '.png' }
  // GIF87a / GIF89a
  if (buffer.subarray(0, 6).toString('ascii').match(/^GIF8[79]a$/)) return { mime: 'image/gif', ext: '.gif' }
  // WEBP RIFF....WEBP
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { mime: 'image/webp', ext: '.webp' }
  }
  return null
}
