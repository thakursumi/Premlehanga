import fs from 'node:fs'
import path from 'node:path'
import { hasPermission, parseCookies } from './adminSecurity.js'
import { createAdminService } from './adminService.js'
import { createBookingService } from './bookingService.js'
import { openDatabase } from './db.js'
import { createNotificationService } from './notificationService.js'
import { createRateLimiter, safeEqualString, verifyAdminAuth } from './security.js'

const MAX_BODY_BYTES = 64 * 1024
const MAX_UPLOAD_BODY_BYTES = 8 * 1024 * 1024 // accommodates base64 overhead for 5 MiB images
const SESSION_COOKIE = 'pls_admin_session'

function safeDecode(segment) {
  try {
    return decodeURIComponent(segment)
  } catch {
    throw Object.assign(new Error('Malformed URL encoding.'), { status: 400 })
  }
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  })
  res.end(JSON.stringify(data))
}

function sendCsv(res, filename, content) {
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  })
  res.end(content)
}

function readRawBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0
    let tooLarge = false
    const chunks = []
    req.on('data', (chunk) => {
      if (tooLarge) return
      size += chunk.length
      if (size > limit) {
        tooLarge = true
        chunks.length = 0
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Request body too large.'), { status: 413 }))
        return
      }
      resolve(Buffer.concat(chunks))
    })
    req.on('error', (err) => reject(Object.assign(err, { status: 400 })))
  })
}

function readJsonBody(req, limit = MAX_BODY_BYTES) {
  return readRawBody(req, limit).then((buf) => {
    if (!buf.length) return {}
    try {
      return JSON.parse(buf.toString('utf8'))
    } catch {
      throw Object.assign(new Error('Malformed JSON payload.'), { status: 400 })
    }
  })
}

function applyCorsHeaders(req, res) {
  const allowed = (process.env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean)
  const origin = req.headers.origin
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Idempotency-Key, X-Requested-With')
  }
}

export function createApiHandler({ dbPath, rateLimitMax, env = process.env, fetchImpl = fetch } = {}) {
  const db = openDatabase(dbPath)
  const notifications = createNotificationService(db, { env, fetchImpl })
  const service = createBookingService(db, { notifications })
  const admin = createAdminService(db, { dbPath, notifications })
  const submitLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: rateLimitMax || 25 })
  const lookupLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: rateLimitMax || 40 })
  const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: rateLimitMax || 15 })
  const webhookLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: rateLimitMax || 120 })

  function authenticateAdmin(req) {
    // 1. HttpOnly session cookie auth (browser Admin Panel)
    const cookies = parseCookies(req.headers.cookie)
    if (cookies[SESSION_COOKIE]) {
      const user = admin.getSessionUser(cookies[SESSION_COOKIE])
      if (user) return { ok: true, user, sessionToken: cookies[SESSION_COOKIE], authType: 'cookie' }
    }
    // 2. Backwards-compatible Bearer token auth (APPOINTMENT_ADMIN_TOKEN env var -> owner role)
    const authHeader = req.headers.authorization
    if (authHeader) {
      const check = verifyAdminAuth(authHeader)
      if (check.ok) {
        return {
          ok: true,
          user: { id: 'env-token', email: 'token-admin@local', name: 'API Token Admin', role: 'owner' },
          authType: 'bearer',
        }
      }
      return { ok: false, status: check.status, error: check.error }
    }
    // Fail closed with 503 if neither user accounts nor env token are configured
    const userCount = db.prepare('SELECT COUNT(*) as c FROM admin_users').get().c
    const envConfigured = Boolean(process.env.APPOINTMENT_ADMIN_TOKEN && process.env.APPOINTMENT_ADMIN_TOKEN.trim().length >= 24)
    if (userCount === 0 && !envConfigured) {
      return { ok: false, status: 503, error: 'Admin authentication is not configured yet. Run npm run admin:create.' }
    }
    return { ok: false, status: 401, error: 'Authentication required.' }
  }

  function requirePerm(res, user, perm) {
    if (!hasPermission(user.role, perm)) {
      admin.logAudit({ actor: user, action: 'auth.denied', resourceType: 'permission', resourceId: perm, outcome: 'denied', summary: `Denied ${perm}` })
      sendJson(res, 403, { ok: false, error: 'You do not have permission for this action.' })
      return false
    }
    return true
  }

  async function handle(req, res) {
    applyCorsHeaders(req, res)
    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    const url = new URL(req.url || '/', 'http://127.0.0.1')
    const pathname = url.pathname.replace(/\/+$/, '') || '/'
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim()

    try {
      // ---- Public Endpoints ----
      if (pathname === '/api/health' && req.method === 'GET') {
        const cfg = service.getConfig()
        return sendJson(res, 200, {
          ok: true,
          database: 'sqlite',
          liveSlotsConfigured: cfg.isLiveSlotsConfigured,
          timezone: cfg.timezone,
        })
      }

      if (pathname === '/api/public/catalog' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, ...admin.getPublicCatalog() })
      }

      // Safe uploaded media serving (UUID filenames only, no traversal)
      const mediaMatch = pathname.match(/^\/api\/media\/([A-Za-z0-9._-]{4,80})$/)
      if (mediaMatch && req.method === 'GET') {
        const safeName = path.basename(mediaMatch[1])
        const row = db.prepare('SELECT mime_type FROM media_assets WHERE filename = ?').get(safeName)
        const filePath = path.join(admin.uploadsDir, safeName)
        if (!row || !fs.existsSync(filePath)) {
          return sendJson(res, 404, { ok: false, error: 'Media asset not found.' })
        }
        const buf = fs.readFileSync(filePath)
        res.writeHead(200, {
          'Content-Type': row.mime_type,
          'Content-Length': buf.length,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=86400',
        })
        res.end(buf)
        return
      }

      if (pathname === '/api/availability' && req.method === 'GET') {
        const date = url.searchParams.get('date') || ''
        return sendJson(res, 200, { ok: true, availability: service.getAvailabilityForDate(date) })
      }

      if (pathname === '/api/appointments' && req.method === 'POST') {
        const rl = submitLimiter.check(`submit:${ip}`)
        if (!rl.allowed) {
          return sendJson(res, 429, { ok: false, error: 'Too many requests. Please try again later.' }, { 'Retry-After': String(rl.retryAfterSec) })
        }
        const body = await readJsonBody(req)
        const idempotencyKey = req.headers['idempotency-key'] || body.idempotencyKey
        const result = service.createAppointment(body, idempotencyKey)
        return sendJson(res, result.status, result)
      }

      if (pathname === '/api/appointments/lookup' && req.method === 'POST') {
        const rl = lookupLimiter.check(`lookup:${ip}`)
        if (!rl.allowed) {
          return sendJson(res, 429, { ok: false, error: 'Too many lookup attempts. Please wait and retry.' }, { 'Retry-After': String(rl.retryAfterSec) })
        }
        const body = await readJsonBody(req)
        const result = service.lookupAppointment(body)
        return sendJson(res, result.status, result)
      }

      if (pathname === '/api/appointments/cancel' && req.method === 'POST') {
        const rl = lookupLimiter.check(`cancel:${ip}`)
        if (!rl.allowed) return sendJson(res, 429, { ok: false, error: 'Too many requests.' })
        const body = await readJsonBody(req)
        const result = service.cancelAppointment(body)
        return sendJson(res, result.status, result)
      }

      if (pathname === '/api/appointments/reschedule' && req.method === 'POST') {
        const rl = lookupLimiter.check(`reschedule:${ip}`)
        if (!rl.allowed) return sendJson(res, 429, { ok: false, error: 'Too many requests.' })
        const body = await readJsonBody(req)
        const result = service.rescheduleAppointment(body)
        return sendJson(res, result.status, result)
      }

      // ---- Verified Provider Webhooks ----
      if (pathname === '/api/webhooks/whatsapp' && req.method === 'GET') {
        const challenge = notifications.handleWhatsAppWebhookGet(url.searchParams)
        if (!challenge.ok) return sendJson(res, challenge.status, { ok: false, error: challenge.error })
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
        res.end(challenge.challenge)
        return
      }

      if (pathname === '/api/webhooks/whatsapp' && req.method === 'POST') {
        if (!webhookLimiter.check(`wh:wa:${ip}`).allowed) return sendJson(res, 429, { ok: false, error: 'Too many requests.' })
        const raw = await readRawBody(req, 512 * 1024)
        const result = notifications.handleWhatsAppWebhookPost(raw, req.headers['x-hub-signature-256'])
        return sendJson(res, result.status, result)
      }

      if (pathname === '/api/webhooks/resend' && req.method === 'POST') {
        if (!webhookLimiter.check(`wh:resend:${ip}`).allowed) return sendJson(res, 429, { ok: false, error: 'Too many requests.' })
        const raw = await readRawBody(req, 512 * 1024)
        const result = notifications.handleResendWebhookPost(raw, req.headers)
        return sendJson(res, result.status, result)
      }

      // ---- Protected Scheduled Notification Worker Endpoint (Vercel Cron / external cron) ----
      if (pathname === '/api/jobs/notifications/process' && req.method === 'POST') {
        const cronSecret = env.CRON_SECRET ? String(env.CRON_SECRET).trim() : ''
        if (cronSecret.length < 24) {
          return sendJson(res, 503, { ok: false, error: 'CRON_SECRET is not configured (>= 24 chars required).' })
        }
        const authHeader = String(req.headers.authorization || '')
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
        if (!token || !safeEqualString(token, cronSecret)) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized worker trigger.' })
        }
        const summary = await notifications.processDueNotifications({ limit: Number(url.searchParams.get('limit')) || 15 })
        return sendJson(res, 200, { ok: true, summary })
      }

      // ---- Admin Login / Logout / Session ----
      if (pathname === '/api/admin/auth/login' && req.method === 'POST') {
        const rl = loginLimiter.check(`login:${ip}`)
        if (!rl.allowed) {
          return sendJson(res, 429, { ok: false, error: 'Too many login attempts. Please wait and retry.' }, { 'Retry-After': String(rl.retryAfterSec) })
        }
        const body = await readJsonBody(req)
        const result = admin.login(body)
        if (!result.ok) return sendJson(res, result.status, result)
        const isHttps = req.headers['x-forwarded-proto'] === 'https'
        const cookie = `${SESSION_COOKIE}=${encodeURIComponent(result.token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${isHttps ? '; Secure' : ''}`
        return sendJson(res, 200, { ok: true, user: result.user, expiresAt: result.expiresAt }, { 'Set-Cookie': cookie })
      }

      if (pathname === '/api/admin/auth/logout' && req.method === 'POST') {
        const auth = authenticateAdmin(req)
        if (auth.ok && auth.sessionToken) admin.logout(auth.sessionToken, auth.user)
        const clearCookie = `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearCookie })
      }

      // ---- Protected Admin Endpoints ----
      if (pathname.startsWith('/api/admin/')) {
        const auth = authenticateAdmin(req)
        if (!auth.ok) return sendJson(res, auth.status, { ok: false, error: auth.error })
        const user = auth.user

        // CSRF defense on cookie-authenticated mutations
        if (auth.authType === 'cookie' && ['POST', 'PATCH', 'DELETE', 'PUT'].includes(req.method)) {
          if (req.headers['x-requested-with'] !== 'PremAdmin') {
            return sendJson(res, 403, { ok: false, error: 'Missing CSRF request header.' })
          }
        }

        if (pathname === '/api/admin/auth/me' && req.method === 'GET') {
          return sendJson(res, 200, { ok: true, user })
        }

        if (pathname === '/api/admin/dashboard' && req.method === 'GET') {
          if (!requirePerm(res, user, 'dashboard:read')) return
          return sendJson(res, 200, admin.getDashboardMetrics({ days: url.searchParams.get('days') }))
        }

        // Appointments
        if (pathname === '/api/admin/appointments' && req.method === 'GET') {
          if (!requirePerm(res, user, 'appointments:read')) return
          const result = service.listAppointmentsAdmin({
            status: url.searchParams.get('status') || '',
            q: url.searchParams.get('q') || '',
          })
          return sendJson(res, result.status, result)
        }

        if (pathname === '/api/admin/exports/appointments.csv' && req.method === 'GET') {
          if (!requirePerm(res, user, 'exports:appointments')) return
          return sendCsv(res, 'prem-appointments.csv', admin.exportAppointmentsCsv(user))
        }

        if (pathname === '/api/admin/exports/products.csv' && req.method === 'GET') {
          if (!requirePerm(res, user, 'exports:catalogue')) return
          return sendCsv(res, 'prem-products.csv', admin.exportProductsCsv(user))
        }

        const apptStatusMatch = pathname.match(/^\/api\/admin\/appointments\/([^/]+)\/status$/)
        if (apptStatusMatch && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'appointments:write')) return
          const body = await readJsonBody(req)
          const ref = safeDecode(apptStatusMatch[1])
          const result = service.updateStatusAdmin(ref, body)
          if (result.ok) {
            admin.logAudit({ actor: user, action: 'appointment.status', resourceType: 'appointment', resourceId: ref, summary: `-> ${body.status}` })
          }
          return sendJson(res, result.status, result)
        }

        const apptNoteMatch = pathname.match(/^\/api\/admin\/appointments\/([^/]+)\/note$/)
        if (apptNoteMatch && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'appointments:write')) return
          const body = await readJsonBody(req)
          const result = admin.updateAppointmentNote(safeDecode(apptNoteMatch[1]), body.note, user)
          return sendJson(res, result.status, result)
        }

        const apptDetailMatch = pathname.match(/^\/api\/admin\/appointments\/([^/]+)$/)
        if (apptDetailMatch && req.method === 'GET') {
          if (!requirePerm(res, user, 'appointments:read')) return
          const result = service.getAppointmentAdmin(safeDecode(apptDetailMatch[1]))
          return sendJson(res, result.status, result)
        }

        // Availability
        if (pathname === '/api/admin/availability' && req.method === 'GET') {
          if (!requirePerm(res, user, 'availability:read')) return
          return sendJson(res, 200, { ok: true, availability: service.getConfig() })
        }
        if (pathname === '/api/admin/availability' && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'availability:write')) return
          const body = await readJsonBody(req)
          const result = service.updateAvailabilityAdmin(body)
          if (result.ok) {
            admin.logAudit({ actor: user, action: 'availability.update', resourceType: 'availability', resourceId: '1', summary: `live=${result.availability.isLiveSlotsConfigured}` })
          }
          return sendJson(res, result.status, result)
        }

        // Enquiries
        if (pathname === '/api/admin/enquiries' && req.method === 'GET') {
          if (!requirePerm(res, user, 'enquiries:read')) return
          const result = admin.listEnquiries({ status: url.searchParams.get('status') || '', q: url.searchParams.get('q') || '' })
          return sendJson(res, result.status, result)
        }
        if (pathname === '/api/admin/enquiries' && req.method === 'POST') {
          if (!requirePerm(res, user, 'enquiries:write')) return
          const body = await readJsonBody(req)
          const result = admin.createEnquiry(body, user)
          return sendJson(res, result.status, result)
        }
        const enqMatch = pathname.match(/^\/api\/admin\/enquiries\/([^/]+)$/)
        if (enqMatch && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'enquiries:write')) return
          const body = await readJsonBody(req)
          const result = admin.updateEnquiry(safeDecode(enqMatch[1]), body, user)
          return sendJson(res, result.status, result)
        }

        // Customers
        if (pathname === '/api/admin/customers' && req.method === 'GET') {
          if (!requirePerm(res, user, 'customers:read')) return
          const result = admin.listCustomers({ q: url.searchParams.get('q') || '' })
          return sendJson(res, result.status, result)
        }

        // Products
        if (pathname === '/api/admin/products' && req.method === 'GET') {
          if (!requirePerm(res, user, 'products:read')) return
          const result = admin.listProductsAdmin({ status: url.searchParams.get('status') || '', q: url.searchParams.get('q') || '' })
          return sendJson(res, result.status, result)
        }
        if (pathname === '/api/admin/products' && req.method === 'POST') {
          if (!requirePerm(res, user, 'products:write')) return
          const body = await readJsonBody(req)
          const result = admin.createProduct(body, user)
          return sendJson(res, result.status, result)
        }
        const prodMatch = pathname.match(/^\/api\/admin\/products\/([^/]+)$/)
        if (prodMatch && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'products:write')) return
          const body = await readJsonBody(req)
          const result = admin.updateProduct(safeDecode(prodMatch[1]), body, user)
          return sendJson(res, result.status, result)
        }

        // Collections
        if (pathname === '/api/admin/collections' && req.method === 'GET') {
          if (!requirePerm(res, user, 'collections:read')) return
          return sendJson(res, 200, admin.listCollectionsAdmin())
        }
        if (pathname === '/api/admin/collections' && req.method === 'POST') {
          if (!requirePerm(res, user, 'collections:write')) return
          const body = await readJsonBody(req)
          const result = admin.createCollection(body, user)
          return sendJson(res, result.status, result)
        }
        const colMatch = pathname.match(/^\/api\/admin\/collections\/([^/]+)$/)
        if (colMatch && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'collections:write')) return
          const body = await readJsonBody(req)
          const result = admin.updateCollection(safeDecode(colMatch[1]), body, user)
          return sendJson(res, result.status, result)
        }

        // Media Library
        if (pathname === '/api/admin/media' && req.method === 'GET') {
          if (!requirePerm(res, user, 'media:read')) return
          return sendJson(res, 200, admin.listMedia())
        }
        if (pathname === '/api/admin/media' && req.method === 'POST') {
          if (!requirePerm(res, user, 'media:write')) return
          const body = await readJsonBody(req, MAX_UPLOAD_BODY_BYTES)
          const result = admin.uploadMedia(body, user)
          return sendJson(res, result.status, result)
        }
        const medDelMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)$/)
        if (medDelMatch && req.method === 'DELETE') {
          if (!requirePerm(res, user, 'media:write')) return
          const result = admin.deleteMedia(safeDecode(medDelMatch[1]), user)
          return sendJson(res, result.status, result)
        }

        // Content
        if (pathname === '/api/admin/content' && req.method === 'GET') {
          if (!requirePerm(res, user, 'content:read')) return
          return sendJson(res, 200, admin.getContent())
        }
        const contentMatch = pathname.match(/^\/api\/admin\/content\/([^/]+)$/)
        if (contentMatch && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'content:write')) return
          const body = await readJsonBody(req)
          const result = admin.updateContent(safeDecode(contentMatch[1]), body, user)
          return sendJson(res, result.status, result)
        }

        // Settings
        if (pathname === '/api/admin/settings' && req.method === 'GET') {
          if (!requirePerm(res, user, 'settings:read')) return
          return sendJson(res, 200, admin.getSettings())
        }
        if (pathname === '/api/admin/settings' && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'settings:write')) return
          const body = await readJsonBody(req)
          const result = admin.updateSettings(body, user)
          return sendJson(res, result.status, result)
        }

        // Users & Audit logs (Owner)
        if (pathname === '/api/admin/users' && req.method === 'GET') {
          if (!requirePerm(res, user, 'users:read')) return
          return sendJson(res, 200, admin.listUsers())
        }
        if (pathname === '/api/admin/users' && req.method === 'POST') {
          if (!requirePerm(res, user, 'users:write')) return
          const body = await readJsonBody(req)
          const result = admin.createUser(body, user)
          return sendJson(res, result.status, result)
        }
        const userMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/)
        if (userMatch && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'users:write')) return
          const body = await readJsonBody(req)
          const result = admin.updateUser(safeDecode(userMatch[1]), body, user)
          return sendJson(res, result.status, result)
        }
        if (pathname === '/api/admin/audit-logs' && req.method === 'GET') {
          if (!requirePerm(res, user, 'audit:read')) return
          return sendJson(res, 200, admin.listAuditLogs({ action: url.searchParams.get('action') || '', limit: url.searchParams.get('limit') }))
        }

        // Notifications Center (Phase 15)
        if (pathname === '/api/admin/notifications' && req.method === 'GET') {
          if (!requirePerm(res, user, 'notifications:read')) return
          const result = notifications.listNotifications({
            status: url.searchParams.get('status') || '',
            channel: url.searchParams.get('channel') || '',
            eventType: url.searchParams.get('eventType') || '',
            q: url.searchParams.get('q') || '',
          }, { revealFullRecipient: user.role === 'owner' })
          return sendJson(res, result.status, result)
        }
        if (pathname === '/api/admin/notifications/status' && req.method === 'GET') {
          if (!requirePerm(res, user, 'notifications:read')) return
          const liveCheck = url.searchParams.get('live') === 'true'
          const result = await notifications.getProviderStatus({ liveCheck })
          return sendJson(res, result.status, result)
        }
        if (pathname === '/api/admin/notifications/settings' && req.method === 'PATCH') {
          if (!requirePerm(res, user, 'notifications:settings')) return
          const body = await readJsonBody(req)
          const result = notifications.updateSettings(body)
          if (result.ok) {
            admin.logAudit({ actor: user, action: 'notifications.settings', resourceType: 'notification_settings', resourceId: '1', summary: 'Updated notification/reminder settings' })
          }
          return sendJson(res, result.status, result)
        }
        if (pathname === '/api/admin/notifications/process' && req.method === 'POST') {
          if (!requirePerm(res, user, 'notifications:settings')) return
          const summary = await notifications.processDueNotifications({ workerId: `admin-${user.role}`, limit: 15 })
          admin.logAudit({ actor: user, action: 'notifications.process', resourceType: 'notification_outbox', summary: `claimed=${summary.claimed} accepted=${summary.accepted}` })
          return sendJson(res, 200, { ok: true, summary })
        }
        const notifRetryMatch = pathname.match(/^\/api\/admin\/notifications\/([^/]+)\/retry$/)
        if (notifRetryMatch && req.method === 'POST') {
          if (!requirePerm(res, user, 'notifications:write')) return
          const id = safeDecode(notifRetryMatch[1])
          const result = notifications.retryNotification(id)
          if (result.ok) admin.logAudit({ actor: user, action: 'notifications.retry', resourceType: 'notification', resourceId: id, summary: 'Queued retry' })
          return sendJson(res, result.status, result)
        }
        const notifCancelMatch = pathname.match(/^\/api\/admin\/notifications\/([^/]+)\/cancel$/)
        if (notifCancelMatch && req.method === 'POST') {
          if (!requirePerm(res, user, 'notifications:write')) return
          const id = safeDecode(notifCancelMatch[1])
          const result = notifications.cancelNotification(id)
          if (result.ok) admin.logAudit({ actor: user, action: 'notifications.cancel', resourceType: 'notification', resourceId: id, summary: 'Cancelled unsent notification' })
          return sendJson(res, result.status, result)
        }
      }

      return sendJson(res, 404, { ok: false, error: 'API endpoint not found.' })
    } catch (err) {
      if (err?.status === 400 || err?.status === 413) {
        return sendJson(res, err.status, { ok: false, error: err.message })
      }
      console.error('[appointments-api] internal error:', err?.code || err?.name || 'Error')
      return sendJson(res, 500, { ok: false, error: 'An unexpected server error occurred. Please try again.' })
    }
  }

  return { handle, db, service, admin, notifications, close: () => db.close() }
}
