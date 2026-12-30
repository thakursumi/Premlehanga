import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { isValidIsoDate } from '../src/utils/validation.js'
import { buildCsv, hashPassword, ROLES, sniffImageMime, verifyPassword } from './adminSecurity.js'
import { hashSecret } from './security.js'
import { APPOINTMENT_STATUSES, collapseText, getTodayInTimezone } from './validation.js'

const SESSION_TTL_MS = 12 * 60 * 60 * 1000 // 12 hours
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MiB
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function isSafeMediaUrl(url) {
  const s = String(url || '').trim()
  if (!s) return true
  if (s.startsWith('/') && !s.startsWith('//')) return true
  return /^https:\/\/[^\s]+$/i.test(s)
}

export const ENQUIRY_STATUSES = [
  'New',
  'Contacted',
  'Follow-up Required',
  'Appointment Requested',
  'Converted',
  'Closed',
]

export function getUploadsDir(dbPath) {
  if (!dbPath || dbPath === ':memory:') return path.resolve(process.cwd(), 'data', 'test-uploads')
  return path.resolve(path.dirname(dbPath), 'uploads')
}

export function createAdminService(db, { dbPath, notifications } = {}) {
  const uploadsDir = getUploadsDir(dbPath)

  function logAudit({ actor, action, resourceType, resourceId = null, summary = '', outcome = 'success' }) {
    try {
      db.prepare(`
        INSERT INTO audit_logs (actor_id, actor_email, actor_role, action, resource_type, resource_id, summary, outcome, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        actor?.id || null,
        actor?.email || null,
        actor?.role || null,
        action,
        resourceType,
        resourceId,
        String(summary || '').slice(0, 400),
        outcome,
        new Date().toISOString(),
      )
    } catch {
      // Never break request flow if audit write encounters unexpected issue.
    }
  }

  // ---- Authentication & Sessions ----

  function login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase()
    if (!cleanEmail || !password) {
      return { ok: false, status: 400, error: 'Email and password are required.' }
    }
    const user = db.prepare('SELECT * FROM admin_users WHERE email = ?').get(cleanEmail)
    if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
      logAudit({
        actor: { email: cleanEmail },
        action: 'auth.login',
        resourceType: 'session',
        summary: 'Failed login attempt',
        outcome: 'denied',
      })
      return { ok: false, status: 401, error: 'Invalid email or password.' }
    }

    const token = crypto.randomBytes(32).toString('base64url')
    const tokenHash = hashSecret(token)
    const now = new Date()
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString()
    db.prepare('INSERT INTO admin_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
      .run(tokenHash, user.id, expiresAt, now.toISOString())
    db.prepare('UPDATE admin_users SET last_login_at = ? WHERE id = ?').run(now.toISOString(), user.id)

    const publicUser = { id: user.id, email: user.email, name: user.name, role: user.role }
    logAudit({
      actor: publicUser,
      action: 'auth.login',
      resourceType: 'session',
      summary: 'Signed in',
      outcome: 'success',
    })

    return { ok: true, status: 200, token, expiresAt, user: publicUser }
  }

  function getSessionUser(rawToken) {
    if (!rawToken || typeof rawToken !== 'string') return null
    const tokenHash = hashSecret(rawToken)
    const row = db.prepare(`
      SELECT s.token_hash, s.expires_at, u.id, u.email, u.name, u.role, u.is_active
      FROM admin_sessions s
      JOIN admin_users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `).get(tokenHash)
    if (!row) return null
    if (!row.is_active || Date.parse(row.expires_at) <= Date.now()) {
      db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash)
      return null
    }
    return { id: row.id, email: row.email, name: row.name, role: row.role }
  }

  function logout(rawToken, actor) {
    if (rawToken) {
      db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashSecret(rawToken))
    }
    if (actor) {
      logAudit({ actor, action: 'auth.logout', resourceType: 'session', summary: 'Signed out' })
    }
    return { ok: true, status: 200 }
  }

  // ---- Public Storefront Sync Payload ----

  function getPublicCatalog() {
    const colRows = db.prepare('SELECT * FROM collections WHERE is_published = 1 ORDER BY sort_order ASC, title ASC').all()
    const prodRows = db.prepare(`
      SELECT p.* FROM products p
      JOIN collections c ON c.slug = p.collection_slug
      WHERE p.status = 'published' AND c.is_published = 1
      ORDER BY p.sort_order ASC, p.title ASC
    `).all()
    const settingsRow = db.prepare('SELECT * FROM business_settings WHERE id = 1').get()
    const annRow = db.prepare("SELECT value_json, status FROM site_content WHERE key = 'announcement'").get()
    const faqRow = db.prepare("SELECT value_json, status FROM site_content WHERE key = 'faq'").get()
    const polRow = db.prepare("SELECT value_json, status FROM site_content WHERE key = 'policies'").get()

    let announcement = null
    if (annRow?.status === 'published') {
      try { announcement = JSON.parse(annRow.value_json) } catch { announcement = null }
    }
    let faq = null
    if (faqRow?.status === 'published') {
      try { faq = JSON.parse(faqRow.value_json) } catch { faq = null }
    }
    let policies = null
    if (polRow?.status === 'published') {
      try { policies = JSON.parse(polRow.value_json) } catch { policies = null }
    }

    return {
      collections: colRows.map((c) => ({
        slug: c.slug,
        title: c.title,
        short: c.short,
        number: c.number,
        variant: c.variant,
        image: c.image,
        imageAlt: c.image_alt,
        conceptMedia: Boolean(c.concept_media),
        seoTitle: c.seo_title || null,
        seoDescription: c.seo_description || null,
      })),
      products: prodRows.map((p) => {
        let attributes = {}
        try { attributes = JSON.parse(p.attributes_json || '{}') } catch { attributes = {} }
        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          collection: p.collection_slug,
          category: p.category,
          description: p.description,
          variant: p.variant,
          number: p.number,
          image: p.image,
          imageAlt: p.image_alt,
          pricing: p.price_mode === 'fixed' && p.price_amount > 0
            ? { mode: 'fixed', amount: p.price_amount, currency: 'INR' }
            : { mode: 'enquiry' },
          attributes: Object.keys(attributes).length ? attributes : undefined,
          conceptMedia: Boolean(p.concept_media),
          demo: Boolean(p.demo),
          seoTitle: p.seo_title || null,
          seoDescription: p.seo_description || null,
        }
      }),
      announcement,
      faq,
      policies,
      settings: settingsRow ? {
        name: settingsRow.studio_name,
        instagramHandle: settingsRow.instagram_handle,
        instagramUrl: settingsRow.instagram_url,
        studioVisitCopy: settingsRow.studio_visit_copy,
        footerTagline: settingsRow.footer_tagline || 'Elegance, made unforgettable.',
        verifiedAddress: settingsRow.verified_address || '',
        verifiedPhone: settingsRow.verified_phone || '',
        verifiedEmail: settingsRow.verified_email || '',
        businessHours: settingsRow.business_hours || '',
        mapsUrl: settingsRow.maps_url || '',
        whatsappEnquiry: notifications?.getPublicWhatsAppEnquiry() || { enabled: false, number: null, url: null },
      } : null,
    }
  }

  // ---- Dashboard & Analytics (Real SQL Aggregations) ----

  function getDashboardMetrics({ days = 30 } = {}) {
    const cfg = db.prepare('SELECT timezone FROM availability_config WHERE id = 1').get()
    const tz = cfg?.timezone || 'Asia/Kolkata'
    const today = getTodayInTimezone(tz)

    const statusRows = db.prepare('SELECT status, COUNT(*) as c FROM appointments GROUP BY status').all()
    const statusCounts = Object.fromEntries(APPOINTMENT_STATUSES.map((s) => [s, 0]))
    let totalAppointments = 0
    for (const r of statusRows) {
      statusCounts[r.status] = r.c
      totalAppointments += r.c
    }

    const todayCount = db.prepare('SELECT COUNT(*) as c FROM appointments WHERE preferred_date = ?').get(today).c
    const upcomingCount = db.prepare("SELECT COUNT(*) as c FROM appointments WHERE preferred_date >= ? AND status IN ('Pending','Confirmed','Rescheduled')").get(today).c
    const totalEnquiries = db.prepare('SELECT COUNT(*) as c FROM enquiries').get().c
    const publishedProducts = db.prepare("SELECT COUNT(*) as c FROM products WHERE status = 'published'").get().c
    const draftProducts = db.prepare("SELECT COUNT(*) as c FROM products WHERE status = 'draft'").get().c
    const activeCollections = db.prepare('SELECT COUNT(*) as c FROM collections WHERE is_published = 1').get().c

    const upcoming = db.prepare(`
      SELECT booking_reference, customer_name, preferred_date, time_slot, occasion, collection_title, status
      FROM appointments
      WHERE preferred_date >= ? AND status IN ('Pending','Confirmed','Rescheduled')
      ORDER BY preferred_date ASC, time_slot ASC
      LIMIT 8
    `).all(today)

    const recentEnquiries = db.prepare(`
      SELECT id, customer_name, enquiry_type, status, source_page, created_at
      FROM enquiries
      ORDER BY created_at DESC
      LIMIT 6
    `).all()

    const safeDays = Math.min(Math.max(7, Number(days) || 30), 365)
    const sinceIso = new Date(Date.now() - safeDays * 86400000).toISOString()
    const trendRows = db.prepare(`
      SELECT substr(created_at, 1, 10) as day, COUNT(*) as count
      FROM appointments
      WHERE created_at >= ?
      GROUP BY day
      ORDER BY day ASC
    `).all(sinceIso)

    const collectionRows = db.prepare(`
      SELECT COALESCE(collection_title, 'Unspecified') as collection, COUNT(*) as count
      FROM appointments
      GROUP BY collection
      ORDER BY count DESC
    `).all()

    const enquiryStatusRows = db.prepare('SELECT status, COUNT(*) as count FROM enquiries GROUP BY status').all()

    return {
      ok: true,
      status: 200,
      timezone: tz,
      today,
      rangeDays: safeDays,
      metrics: {
        totalAppointments,
        todayAppointments: todayCount,
        upcomingAppointments: upcomingCount,
        pendingRequests: statusCounts.Pending,
        confirmedAppointments: statusCounts.Confirmed,
        completedAppointments: statusCounts.Completed,
        cancelledAppointments: statusCounts.Cancelled,
        totalEnquiries,
        publishedProducts,
        draftProducts,
        activeCollections,
      },
      statusDistribution: APPOINTMENT_STATUSES.map((status) => ({ status, count: statusCounts[status] })),
      trendByDay: trendRows,
      collectionBreakdown: collectionRows,
      enquiryBreakdown: enquiryStatusRows,
      upcomingAppointments: upcoming,
      recentEnquiries,
    }
  }

  // ---- Internal Note on Appointment ----

  function updateAppointmentNote(idOrRef, note, actor) {
    const row = db.prepare('SELECT * FROM appointments WHERE id = ? OR booking_reference = ?').get(idOrRef, idOrRef)
    if (!row) return { ok: false, status: 404, error: 'Appointment not found.' }
    const cleanNote = String(note || '').trim().slice(0, 1000) || null
    db.prepare('UPDATE appointments SET internal_note = ?, updated_at = ? WHERE id = ?')
      .run(cleanNote, new Date().toISOString(), row.id)
    logAudit({ actor, action: 'appointment.note', resourceType: 'appointment', resourceId: row.booking_reference, summary: 'Updated internal note' })
    return { ok: true, status: 200, internalNote: cleanNote }
  }

  // ---- Enquiries CRUD ----

  function listEnquiries({ status, q } = {}) {
    const clauses = []
    const params = []
    if (status && ENQUIRY_STATUSES.includes(status)) {
      clauses.push('status = ?')
      params.push(status)
    }
    if (q && collapseText(q)) {
      const like = `%${collapseText(q)}%`
      clauses.push('(customer_name LIKE ? OR contact LIKE ? OR note LIKE ?)')
      params.push(like, like, like)
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const rows = db.prepare(`SELECT * FROM enquiries ${where} ORDER BY created_at DESC LIMIT 200`).all(...params)
    return {
      ok: true,
      status: 200,
      enquiries: rows.map((r) => ({
        ...r,
        productSlugs: (() => { try { return JSON.parse(r.product_slugs_json || '[]') } catch { return [] } })(),
      })),
    }
  }

  function createEnquiry(payload, actor) {
    const customerName = collapseText(payload?.customerName)
    const contact = collapseText(payload?.contact)
    if (!customerName || !contact) {
      return { ok: false, status: 400, error: 'Customer name and contact are required.' }
    }
    const followUpDate = collapseText(payload?.followUpDate || '') || null
    if (followUpDate && !isValidIsoDate(followUpDate)) {
      return { ok: false, status: 400, error: 'Follow-up date must be a valid YYYY-MM-DD calendar date.' }
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const status = ENQUIRY_STATUSES.includes(payload?.status) ? payload.status : 'New'
    db.prepare(`
      INSERT INTO enquiries (id, customer_name, contact, enquiry_type, collection_slug, product_slugs_json, source_page, note, status, internal_note, follow_up_date, assigned_to, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      customerName.slice(0, 120),
      contact.slice(0, 160),
      collapseText(payload?.enquiryType || 'manual').slice(0, 40),
      collapseText(payload?.collectionSlug || '') || null,
      JSON.stringify(Array.isArray(payload?.productSlugs) ? payload.productSlugs.slice(0, 20) : []),
      collapseText(payload?.sourcePage || 'admin') || null,
      String(payload?.note || '').trim().slice(0, 1000) || null,
      status,
      String(payload?.internalNote || '').trim().slice(0, 1000) || null,
      followUpDate,
      collapseText(payload?.assignedTo || '').slice(0, 100) || null,
      now,
      now,
    )
    const enquiryRow = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id)
    notifications?.enqueueEnquiryEvent(enquiryRow)
    logAudit({ actor, action: 'enquiry.create', resourceType: 'enquiry', resourceId: id, summary: `Logged enquiry for ${customerName}` })
    return { ok: true, status: 201, enquiry: enquiryRow }
  }

  function updateEnquiry(id, payload, actor) {
    const row = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id)
    if (!row) return { ok: false, status: 404, error: 'Enquiry not found.' }
    const nextStatus = payload?.status && ENQUIRY_STATUSES.includes(payload.status) ? payload.status : row.status
    const nextInternal = 'internalNote' in (payload || {}) ? (String(payload.internalNote || '').trim().slice(0, 1000) || null) : row.internal_note
    const nextFollowUp = 'followUpDate' in (payload || {}) ? (collapseText(payload.followUpDate || '') || null) : row.follow_up_date
    if (nextFollowUp && !isValidIsoDate(nextFollowUp)) {
      return { ok: false, status: 400, error: 'Follow-up date must be a valid YYYY-MM-DD calendar date.' }
    }
    const nextLinked = 'linkedAppointmentId' in (payload || {}) ? (payload.linkedAppointmentId || null) : row.linked_appointment_id
    const nextAssigned = 'assignedTo' in (payload || {}) ? (collapseText(payload.assignedTo || '').slice(0, 100) || null) : row.assigned_to
    db.prepare('UPDATE enquiries SET status = ?, internal_note = ?, follow_up_date = ?, linked_appointment_id = ?, assigned_to = ?, updated_at = ? WHERE id = ?')
      .run(nextStatus, nextInternal, nextFollowUp, nextLinked, nextAssigned, new Date().toISOString(), id)
    logAudit({ actor, action: 'enquiry.update', resourceType: 'enquiry', resourceId: id, summary: `Status=${nextStatus}` })
    return { ok: true, status: 200, enquiry: db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) }
  }

  // ---- Customers (Derived by normalized phone — never merges purely by name) ----

  function listCustomers({ q } = {}) {
    const appts = db.prepare('SELECT * FROM appointments ORDER BY created_at DESC').all()
    const byPhone = new Map()
    for (const a of appts) {
      const key = a.phone_normalized
      if (!byPhone.has(key)) {
        byPhone.set(key, {
          phoneNormalized: key,
          customerName: a.customer_name,
          email: a.email,
          appointmentCount: 0,
          latestDate: a.preferred_date,
          statuses: {},
          collections: new Set(),
          appointments: [],
        })
      }
      const entry = byPhone.get(key)
      entry.appointmentCount += 1
      entry.statuses[a.status] = (entry.statuses[a.status] || 0) + 1
      if (a.collection_title) entry.collections.add(a.collection_title)
      entry.appointments.push({
        bookingReference: a.booking_reference,
        preferredDate: a.preferred_date,
        status: a.status,
        occasion: a.occasion,
        collectionTitle: a.collection_title,
      })
    }
    let list = [...byPhone.values()].map((c) => ({ ...c, collections: [...c.collections] }))
    if (q && collapseText(q)) {
      const term = collapseText(q).toLowerCase()
      list = list.filter((c) =>
        `${c.customerName} ${c.phoneNormalized} ${c.email || ''}`.toLowerCase().includes(term),
      )
    }
    return { ok: true, status: 200, customers: list }
  }

  // ---- Products CRUD ----

  function listProductsAdmin({ status, q } = {}) {
    const clauses = []
    const params = []
    if (status && ['published', 'draft', 'archived'].includes(status)) {
      clauses.push('status = ?')
      params.push(status)
    }
    if (q && collapseText(q)) {
      const like = `%${collapseText(q)}%`
      clauses.push('(title LIKE ? OR slug LIKE ? OR category LIKE ?)')
      params.push(like, like, like)
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const rows = db.prepare(`SELECT * FROM products ${where} ORDER BY sort_order ASC, title ASC`).all(...params)
    return {
      ok: true,
      status: 200,
      products: rows.map((p) => ({
        ...p,
        conceptMedia: Boolean(p.concept_media),
        demo: Boolean(p.demo),
        attributes: (() => { try { return JSON.parse(p.attributes_json || '{}') } catch { return {} } })(),
      })),
    }
  }

  function createProduct(payload, actor) {
    const title = collapseText(payload?.title)
    const slug = collapseText(payload?.slug).toLowerCase()
    const collectionSlug = collapseText(payload?.collectionSlug)
    if (!title) return { ok: false, status: 400, error: 'Product title is required.' }
    if (!SLUG_RE.test(slug)) return { ok: false, status: 400, error: 'Slug must be lowercase letters, numbers, and hyphens.' }
    const col = db.prepare('SELECT * FROM collections WHERE slug = ?').get(collectionSlug)
    if (!col) return { ok: false, status: 400, error: 'Selected collection does not exist.' }
    if (db.prepare('SELECT slug FROM products WHERE slug = ?').get(slug)) {
      return { ok: false, status: 409, error: 'A product with this slug already exists.' }
    }
    const rawImage = String(payload?.image || '').trim()
    if (!isSafeMediaUrl(rawImage)) {
      return { ok: false, status: 400, error: 'Image URL must be a relative path starting with / or an https:// URL.' }
    }
    const priceMode = payload?.priceMode === 'fixed' ? 'fixed' : 'enquiry'
    const priceAmount = priceMode === 'fixed' && Number(payload?.priceAmount) > 0 ? Math.round(Number(payload.priceAmount)) : null
    const status = ['published', 'draft', 'archived'].includes(payload?.status) ? payload.status : 'draft'
    const nextOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as o FROM products').get().o
    const num = String(nextOrder + 1).padStart(2, '0')
    const now = new Date().toISOString()

    db.prepare(`
      INSERT INTO products (
        slug, id, title, collection_slug, category, description, variant, number,
        image, image_alt, price_mode, price_amount, attributes_json, concept_media,
        demo, status, seo_title, seo_description, sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
    `).run(
      slug, slug, title.slice(0, 120), collectionSlug, col.title,
      String(payload?.description || '').trim().slice(0, 1000),
      col.variant || 'carmine', num,
      String(payload?.image || '').trim(),
      String(payload?.imageAlt || title).trim().slice(0, 300),
      priceMode, priceAmount,
      JSON.stringify(payload?.attributes && typeof payload.attributes === 'object' ? payload.attributes : {}),
      payload?.conceptMedia ? 1 : 0,
      status,
      String(payload?.seoTitle || '').trim().slice(0, 120) || null,
      String(payload?.seoDescription || '').trim().slice(0, 240) || null,
      nextOrder,
      now,
    )
    logAudit({ actor, action: 'product.create', resourceType: 'product', resourceId: slug, summary: `Created ${title} (${status})` })
    return { ok: true, status: 201, product: db.prepare('SELECT * FROM products WHERE slug = ?').get(slug) }
  }

  function updateProduct(slug, payload, actor) {
    const existing = db.prepare('SELECT * FROM products WHERE slug = ?').get(slug)
    if (!existing) return { ok: false, status: 404, error: 'Product not found.' }
    const colSlug = payload?.collectionSlug || existing.collection_slug
    const col = db.prepare('SELECT * FROM collections WHERE slug = ?').get(colSlug)
    if (!col) return { ok: false, status: 400, error: 'Selected collection does not exist.' }

    const title = 'title' in (payload || {}) ? collapseText(payload.title) : existing.title
    if (!title) return { ok: false, status: 400, error: 'Product title cannot be empty.' }
    const status = payload?.status && ['published', 'draft', 'archived'].includes(payload.status) ? payload.status : existing.status
    const priceMode = 'priceMode' in (payload || {}) ? (payload.priceMode === 'fixed' ? 'fixed' : 'enquiry') : existing.price_mode
    const priceAmount = priceMode === 'fixed'
      ? (Number(payload?.priceAmount ?? existing.price_amount) > 0 ? Math.round(Number(payload?.priceAmount ?? existing.price_amount)) : null)
      : null

    const nextImage = 'image' in (payload || {}) ? String(payload.image || '').trim() : existing.image
    if (!isSafeMediaUrl(nextImage)) {
      return { ok: false, status: 400, error: 'Image URL must be a relative path starting with / or an https:// URL.' }
    }
    db.prepare(`
      UPDATE products SET
        title = ?, collection_slug = ?, category = ?, description = ?,
        image = ?, image_alt = ?, price_mode = ?, price_amount = ?,
        attributes_json = ?, status = ?, seo_title = ?, seo_description = ?,
        updated_at = ?
      WHERE slug = ?
    `).run(
      title.slice(0, 120),
      colSlug,
      col.title,
      'description' in (payload || {}) ? String(payload.description || '').trim().slice(0, 1000) : existing.description,
      nextImage,
      'imageAlt' in (payload || {}) ? String(payload.imageAlt || '').trim().slice(0, 300) : existing.image_alt,
      priceMode,
      priceAmount,
      'attributes' in (payload || {}) && typeof payload.attributes === 'object' ? JSON.stringify(payload.attributes || {}) : existing.attributes_json,
      status,
      'seoTitle' in (payload || {}) ? (String(payload.seoTitle || '').trim().slice(0, 120) || null) : existing.seo_title,
      'seoDescription' in (payload || {}) ? (String(payload.seoDescription || '').trim().slice(0, 240) || null) : existing.seo_description,
      new Date().toISOString(),
      slug,
    )
    logAudit({ actor, action: 'product.update', resourceType: 'product', resourceId: slug, summary: `Updated ${title} (${status})` })
    return { ok: true, status: 200, product: db.prepare('SELECT * FROM products WHERE slug = ?').get(slug) }
  }

  // ---- Collections CRUD ----

  function listCollectionsAdmin() {
    const rows = db.prepare(`
      SELECT c.*, COUNT(p.slug) as product_count
      FROM collections c
      LEFT JOIN products p ON p.collection_slug = c.slug AND p.status != 'archived'
      GROUP BY c.slug
      ORDER BY c.sort_order ASC, c.title ASC
    `).all()
    return { ok: true, status: 200, collections: rows }
  }

  function createCollection(payload, actor) {
    const title = collapseText(payload?.title)
    const slug = collapseText(payload?.slug).toLowerCase()
    if (!title) return { ok: false, status: 400, error: 'Collection title is required.' }
    if (!SLUG_RE.test(slug)) return { ok: false, status: 400, error: 'Slug must be lowercase letters, numbers, and hyphens.' }
    if (db.prepare('SELECT slug FROM collections WHERE slug = ?').get(slug)) {
      return { ok: false, status: 409, error: 'A collection with this slug already exists.' }
    }
    if (!isSafeMediaUrl(payload?.image)) {
      return { ok: false, status: 400, error: 'Collection cover image URL must start with / or https://.' }
    }
    const nextOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as o FROM collections').get().o
    const now = new Date().toISOString()
    db.prepare(`
      INSERT INTO collections (slug, title, short, number, variant, image, image_alt, concept_media, sort_order, is_published, seo_title, seo_description, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      slug,
      title.slice(0, 100),
      String(payload?.short || '').trim().slice(0, 200),
      String(nextOrder + 1).padStart(2, '0'),
      String(payload?.variant || 'carmine'),
      String(payload?.image || '').trim(),
      String(payload?.imageAlt || title).trim().slice(0, 300),
      payload?.conceptMedia ? 1 : 0,
      nextOrder,
      payload?.isPublished === false ? 0 : 1,
      String(payload?.seoTitle || '').trim().slice(0, 120) || null,
      String(payload?.seoDescription || '').trim().slice(0, 240) || null,
      now,
    )
    logAudit({ actor, action: 'collection.create', resourceType: 'collection', resourceId: slug, summary: `Created collection ${title}` })
    return { ok: true, status: 201, collection: db.prepare('SELECT * FROM collections WHERE slug = ?').get(slug) }
  }

  function updateCollection(slug, payload, actor) {
    const existing = db.prepare('SELECT * FROM collections WHERE slug = ?').get(slug)
    if (!existing) return { ok: false, status: 404, error: 'Collection not found.' }
    const title = 'title' in (payload || {}) ? collapseText(payload.title) : existing.title
    if (!title) return { ok: false, status: 400, error: 'Collection title cannot be empty.' }
    const isPublished = 'isPublished' in (payload || {}) ? (payload.isPublished ? 1 : 0) : existing.is_published

    const nextColImage = 'image' in (payload || {}) ? String(payload.image || '').trim() : existing.image
    if (!isSafeMediaUrl(nextColImage)) {
      return { ok: false, status: 400, error: 'Collection cover image URL must start with / or https://.' }
    }
    db.prepare(`
      UPDATE collections SET
        title = ?, short = ?, image = ?, image_alt = ?,
        sort_order = ?, is_published = ?, seo_title = ?, seo_description = ?, updated_at = ?
      WHERE slug = ?
    `).run(
      title.slice(0, 100),
      'short' in (payload || {}) ? String(payload.short || '').trim().slice(0, 200) : existing.short,
      nextColImage,
      'imageAlt' in (payload || {}) ? String(payload.imageAlt || '').trim().slice(0, 300) : existing.image_alt,
      'sortOrder' in (payload || {}) ? Number(payload.sortOrder) || 0 : existing.sort_order,
      isPublished,
      'seoTitle' in (payload || {}) ? (String(payload.seoTitle || '').trim().slice(0, 120) || null) : existing.seo_title,
      'seoDescription' in (payload || {}) ? (String(payload.seoDescription || '').trim().slice(0, 240) || null) : existing.seo_description,
      new Date().toISOString(),
      slug,
    )
    // Keep denormalized product category labels synchronized
    if (title !== existing.title) {
      db.prepare('UPDATE products SET category = ? WHERE collection_slug = ?').run(title, slug)
    }
    logAudit({ actor, action: 'collection.update', resourceType: 'collection', resourceId: slug, summary: `Updated ${title} (published=${isPublished})` })
    return { ok: true, status: 200, collection: db.prepare('SELECT * FROM collections WHERE slug = ?').get(slug) }
  }

  // ---- Media Library (magic-byte validated uploads) ----

  function listMedia() {
    return { ok: true, status: 200, media: db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all() }
  }

  function uploadMedia({ dataBase64, altText, associationType, associationId }, actor) {
    if (!dataBase64 || typeof dataBase64 !== 'string') {
      return { ok: false, status: 400, error: 'Image file data is required.' }
    }
    const cleanBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '')
    const buffer = Buffer.from(cleanBase64, 'base64')
    if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
      return { ok: false, status: 400, error: 'Image must be between 1 byte and 5 MiB.' }
    }
    const detected = sniffImageMime(buffer)
    if (!detected) {
      return { ok: false, status: 400, error: 'Only verified JPEG, PNG, GIF, or WebP images are permitted.' }
    }
    fs.mkdirSync(uploadsDir, { recursive: true })
    const id = crypto.randomUUID()
    const filename = `${id}${detected.ext}`
    fs.writeFileSync(path.join(uploadsDir, filename), buffer)
    const url = `/api/media/${filename}`
    const now = new Date().toISOString()

    db.prepare(`
      INSERT INTO media_assets (id, filename, url, mime_type, size_bytes, alt_text, association_type, association_id, uploaded_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, filename, url, detected.mime, buffer.length,
      collapseText(altText).slice(0, 300),
      collapseText(associationType).slice(0, 40) || null,
      collapseText(associationId).slice(0, 120) || null,
      actor?.email || null,
      now,
    )
    logAudit({ actor, action: 'media.upload', resourceType: 'media', resourceId: id, summary: `Uploaded ${detected.mime} (${buffer.length} B)` })
    return { ok: true, status: 201, asset: db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) }
  }

  function deleteMedia(id, actor) {
    const asset = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id)
    if (!asset) return { ok: false, status: 404, error: 'Media asset not found.' }
    const usedByProd = db.prepare('SELECT slug FROM products WHERE image = ?').get(asset.url)
    const usedByCol = db.prepare('SELECT slug FROM collections WHERE image = ?').get(asset.url)
    if (usedByProd || usedByCol) {
      return { ok: false, status: 409, error: 'Cannot delete media asset currently referenced by a product or collection.' }
    }
    const diskPath = path.join(uploadsDir, path.basename(asset.filename))
    try { if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath) } catch { /* ignore */ }
    db.prepare('DELETE FROM media_assets WHERE id = ?').run(id)
    logAudit({ actor, action: 'media.delete', resourceType: 'media', resourceId: id, summary: `Deleted ${asset.filename}` })
    return { ok: true, status: 200 }
  }

  // ---- Site Content & Business Settings ----

  function getContent() {
    const rows = db.prepare('SELECT * FROM site_content ORDER BY key ASC').all()
    const content = {}
    for (const r of rows) {
      try { content[r.key] = { ...JSON.parse(r.value_json), status: r.status, updatedAt: r.updated_at } } catch { content[r.key] = { status: r.status } }
    }
    return { ok: true, status: 200, content }
  }

  function updateContent(key, payload, actor) {
    if (!/^[a-z0-9_-]{2,40}$/.test(key)) return { ok: false, status: 400, error: 'Invalid content key.' }
    if (key === 'announcement') {
      const items = Array.isArray(payload?.items)
        ? payload.items.map((s) => collapseText(s)).filter(Boolean).slice(0, 4)
        : []
      const value = { enabled: payload?.enabled !== false, items }
      const status = payload?.status === 'draft' ? 'draft' : 'published'
      const now = new Date().toISOString()
      db.prepare(`
        INSERT INTO site_content (key, value_json, status, updated_by, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, status = excluded.status, updated_by = excluded.updated_by, updated_at = excluded.updated_at
      `).run(key, JSON.stringify(value), status, actor?.email || null, now)
      logAudit({ actor, action: 'content.update', resourceType: 'site_content', resourceId: key, summary: `Updated announcement (enabled=${value.enabled}, items=${items.length})` })
      return getContent()
    }
    if (key === 'faq') {
      const items = Array.isArray(payload?.items)
        ? payload.items
            .map((it) => ({
              id: collapseText(it?.id || crypto.randomUUID().slice(0, 8)).slice(0, 40),
              category: collapseText(it?.category || 'General').slice(0, 60),
              question: collapseText(it?.question).slice(0, 200),
              answer: String(it?.answer || '').trim().slice(0, 1200),
            }))
            .filter((it) => it.question && it.answer)
            .slice(0, 40)
        : []
      const status = payload?.status === 'draft' ? 'draft' : 'published'
      const now = new Date().toISOString()
      db.prepare(`
        INSERT INTO site_content (key, value_json, status, updated_by, updated_at)
        VALUES ('faq', ?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, status = excluded.status, updated_by = excluded.updated_by, updated_at = excluded.updated_at
      `).run(JSON.stringify({ items }), status, actor?.email || null, now)
      logAudit({ actor, action: 'content.update', resourceType: 'site_content', resourceId: 'faq', summary: `Updated FAQs (${items.length} entries, status=${status})` })
      return getContent()
    }
    if (key === 'policies') {
      const allowed = ['privacy-policy', 'terms-and-conditions', 'appointment-policy']
      const clean = {}
      for (const slug of allowed) {
        const entry = payload?.entries?.[slug]
        if (!entry || typeof entry !== 'object') continue
        clean[slug] = {
          status: entry.status === 'published' ? 'published' : 'draft',
          lastUpdated: collapseText(entry.lastUpdated || new Date().toISOString().slice(0, 10)).slice(0, 20),
          intro: String(entry.intro || '').trim().slice(0, 1200),
        }
      }
      const hasPublished = Object.values(clean).some((e) => e.status === 'published')
      const now = new Date().toISOString()
      db.prepare(`
        INSERT INTO site_content (key, value_json, status, updated_by, updated_at)
        VALUES ('policies', ?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, status = excluded.status, updated_by = excluded.updated_by, updated_at = excluded.updated_at
      `).run(JSON.stringify({ entries: clean }), hasPublished ? 'published' : 'draft', actor?.email || null, now)
      logAudit({ actor, action: 'content.update', resourceType: 'site_content', resourceId: 'policies', summary: 'Updated policy review states' })
      return getContent()
    }
    return { ok: false, status: 400, error: `Unsupported content key: ${key}` }
  }

  function getSettings() {
    const row = db.prepare('SELECT * FROM business_settings WHERE id = 1').get()
    return {
      ok: true,
      status: 200,
      settings: row,
      notificationsConfigured: false,
      adminTokenConfigured: Boolean(process.env.APPOINTMENT_ADMIN_TOKEN && process.env.APPOINTMENT_ADMIN_TOKEN.length >= 24),
    }
  }

  function updateSettings(payload, actor) {
    const cur = db.prepare('SELECT * FROM business_settings WHERE id = 1').get()
    const studioName = collapseText(payload?.studioName ?? cur.studio_name).slice(0, 120)
    const igHandle = collapseText(payload?.instagramHandle ?? cur.instagram_handle).slice(0, 80)
    const igUrl = collapseText(payload?.instagramUrl ?? cur.instagram_url).slice(0, 200)
    if (igUrl && !/^https:\/\//.test(igUrl)) {
      return { ok: false, status: 400, error: 'Instagram URL must begin with https://' }
    }
    const mapsUrl = collapseText(payload?.mapsUrl ?? cur.maps_url).slice(0, 400)
    if (mapsUrl && !/^https:\/\//.test(mapsUrl)) {
      return { ok: false, status: 400, error: 'Maps URL must begin with https://' }
    }
    const verifiedEmail = collapseText(payload?.verifiedEmail ?? cur.verified_email).slice(0, 120)
    if (verifiedEmail && !EMAIL_RE.test(verifiedEmail)) {
      return { ok: false, status: 400, error: 'Verified email format is invalid.' }
    }
    db.prepare(`
      UPDATE business_settings SET
        studio_name = ?, instagram_handle = ?, instagram_url = ?, studio_visit_copy = ?,
        footer_tagline = ?, verified_address = ?, verified_phone = ?, verified_email = ?,
        business_hours = ?, maps_url = ?, updated_at = ?
      WHERE id = 1
    `).run(
      studioName,
      igHandle,
      igUrl,
      collapseText(payload?.studioVisitCopy ?? cur.studio_visit_copy).slice(0, 240),
      collapseText(payload?.footerTagline ?? cur.footer_tagline).slice(0, 160),
      collapseText(payload?.verifiedAddress ?? cur.verified_address).slice(0, 240),
      collapseText(payload?.verifiedPhone ?? cur.verified_phone).slice(0, 40),
      collapseText(payload?.verifiedEmail ?? cur.verified_email).slice(0, 120),
      collapseText(payload?.businessHours ?? cur.business_hours).slice(0, 200),
      mapsUrl,
      new Date().toISOString(),
    )
    logAudit({ actor, action: 'settings.update', resourceType: 'business_settings', resourceId: '1', summary: 'Updated studio settings' })
    return getSettings()
  }

  // ---- Admin Users & Audit Logs (Owner only) ----

  function listUsers() {
    const rows = db.prepare('SELECT id, email, name, role, is_active, created_at, last_login_at FROM admin_users ORDER BY created_at ASC').all()
    return { ok: true, status: 200, users: rows.map((u) => ({ ...u, isActive: Boolean(u.is_active) })) }
  }

  function createUser(payload, actor) {
    const email = collapseText(payload?.email).toLowerCase()
    const name = collapseText(payload?.name)
    const role = String(payload?.role || '')
    const password = String(payload?.password || '')
    if (!email.includes('@')) return { ok: false, status: 400, error: 'Valid email is required.' }
    if (!name) return { ok: false, status: 400, error: 'Name is required.' }
    if (!ROLES.includes(role)) return { ok: false, status: 400, error: 'Invalid role.' }
    if (password.length < 10) return { ok: false, status: 400, error: 'Password must be at least 10 characters.' }
    if (db.prepare('SELECT id FROM admin_users WHERE email = ?').get(email)) {
      return { ok: false, status: 409, error: 'An admin user with this email already exists.' }
    }
    const id = crypto.randomUUID()
    db.prepare('INSERT INTO admin_users (id, email, name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
      .run(id, email, name.slice(0, 100), role, hashPassword(password), new Date().toISOString())
    logAudit({ actor, action: 'user.create', resourceType: 'admin_user', resourceId: id, summary: `Created ${role} user ${email}` })
    return { ok: true, status: 201, user: db.prepare('SELECT id, email, name, role, is_active, created_at FROM admin_users WHERE id = ?').get(id) }
  }

  function updateUser(id, payload, actor) {
    const target = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id)
    if (!target) return { ok: false, status: 404, error: 'User not found.' }
    const nextRole = payload?.role && ROLES.includes(payload.role) ? payload.role : target.role
    const nextActive = 'isActive' in (payload || {}) ? (payload.isActive ? 1 : 0) : target.is_active

    // Guard against removing/deactivating the last active owner
    if (target.role === 'owner' && (nextRole !== 'owner' || !nextActive)) {
      const activeOwners = db.prepare("SELECT COUNT(*) as c FROM admin_users WHERE role = 'owner' AND is_active = 1").get().c
      if (activeOwners <= 1) {
        return { ok: false, status: 409, error: 'Cannot remove or deactivate the last active Owner.' }
      }
    }
    db.prepare('UPDATE admin_users SET role = ?, is_active = ? WHERE id = ?').run(nextRole, nextActive, id)
    if (!nextActive) db.prepare('DELETE FROM admin_sessions WHERE user_id = ?').run(id)
    logAudit({ actor, action: 'user.update', resourceType: 'admin_user', resourceId: id, summary: `role=${nextRole} active=${nextActive}` })
    return { ok: true, status: 200, user: db.prepare('SELECT id, email, name, role, is_active, created_at FROM admin_users WHERE id = ?').get(id) }
  }

  function listAuditLogs({ action, limit = 100 } = {}) {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 100), 500)
    const rows = action
      ? db.prepare('SELECT * FROM audit_logs WHERE action LIKE ? ORDER BY created_at DESC LIMIT ?').all(`%${collapseText(action)}%`, safeLimit)
      : db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?').all(safeLimit)
    return { ok: true, status: 200, logs: rows }
  }

  // ---- Formula-Safe CSV Exports ----

  function exportAppointmentsCsv(actor) {
    const rows = db.prepare('SELECT * FROM appointments ORDER BY created_at DESC').all()
    const csv = buildCsv(
      ['Booking Ref', 'Status', 'Customer Name', 'Phone', 'Email', 'Preferred Date', 'Time Slot', 'Occasion', 'Collection', 'Designs', 'Created At'],
      rows.map((r) => [r.booking_reference, r.status, r.customer_name, r.phone_normalized, r.email || '', r.preferred_date, r.time_slot || '', r.occasion, r.collection_title || '', r.product_slugs_json, r.created_at]),
    )
    logAudit({ actor, action: 'export.appointments', resourceType: 'export', summary: `Exported ${rows.length} appointments CSV` })
    return csv
  }

  function exportProductsCsv(actor) {
    const rows = db.prepare('SELECT * FROM products ORDER BY sort_order ASC').all()
    const csv = buildCsv(
      ['Slug', 'Title', 'Collection', 'Status', 'Price Mode', 'Price Amount', 'Updated At'],
      rows.map((r) => [r.slug, r.title, r.collection_slug, r.status, r.price_mode, r.price_amount ?? '', r.updated_at]),
    )
    logAudit({ actor, action: 'export.products', resourceType: 'export', summary: `Exported ${rows.length} products CSV` })
    return csv
  }

  return {
    uploadsDir,
    logAudit,
    login,
    getSessionUser,
    logout,
    getPublicCatalog,
    getDashboardMetrics,
    updateAppointmentNote,
    listEnquiries,
    createEnquiry,
    updateEnquiry,
    listCustomers,
    listProductsAdmin,
    createProduct,
    updateProduct,
    listCollectionsAdmin,
    createCollection,
    updateCollection,
    listMedia,
    uploadMedia,
    deleteMedia,
    getContent,
    updateContent,
    getSettings,
    updateSettings,
    listUsers,
    createUser,
    updateUser,
    listAuditLogs,
    exportAppointmentsCsv,
    exportProductsCsv,
  }
}
