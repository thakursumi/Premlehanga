import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { hashPassword, sanitizeCsvCell, sniffImageMime, verifyPassword } from '../server/adminSecurity.js'
import { createApiHandler } from '../server/apiHandler.js'

const TEST_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'prem-admin-test-'))
const TEST_DB = path.join(TEST_DIR, 'test.sqlite')
const VALID_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII='

async function startServer() {
  const api = createApiHandler({ dbPath: TEST_DB, rateLimitMax: 500 })
  const server = http.createServer(api.handle)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  return { api, server, baseUrl: `http://127.0.0.1:${port}` }
}

async function req(baseUrl, urlPath, { method = 'GET', body, cookie, csrf = true, headers = {} } = {}) {
  const finalHeaders = { ...headers }
  if (cookie) finalHeaders.Cookie = cookie
  if (csrf && ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
    finalHeaders['X-Requested-With'] = 'PremAdmin'
  }
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json'
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const setCookie = res.headers.get('set-cookie')
  const ct = res.headers.get('content-type') || ''
  const data = ct.includes('application/json') ? await res.json() : await res.text()
  return { status: res.status, data, setCookie, headers: res.headers }
}

function cookiePair(setCookie) {
  return String(setCookie || '').split(';')[0]
}

describe('Phase 14 Admin Security, RBAC, Sync & API', () => {
  let ctx

  before(async () => {
    delete process.env.APPOINTMENT_ADMIN_TOKEN
    ctx = await startServer()
  })

  after(async () => {
    await new Promise((resolve) => ctx.server.close(resolve))
    ctx.api.close()
    fs.rmSync(TEST_DIR, { recursive: true, force: true })
  })

  it('password hashing uses salted scrypt and verifies accurately', () => {
    const hash = hashPassword('CoutureTest!2026')
    assert.ok(hash.startsWith('scrypt:'))
    assert.equal(verifyPassword('CoutureTest!2026', hash), true)
    assert.equal(verifyPassword('wrong-password', hash), false)
  })

  it('CSV sanitizer neutralizes spreadsheet formula injection', () => {
    assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)")
    assert.equal(sanitizeCsvCell('+1999'), "'+1999")
    assert.equal(sanitizeCsvCell('@cmd'), "'@cmd")
    assert.equal(sanitizeCsvCell('Bridal, "Gold"'), '"Bridal, ""Gold"""')
  })

  it('magic-byte sniffer rejects spoofed text and recognizes valid PNG', () => {
    assert.equal(sniffImageMime(Buffer.from('not really an image')), null)
    const detected = sniffImageMime(Buffer.from(VALID_PNG_BASE64, 'base64'))
    assert.deepEqual(detected, { mime: 'image/png', ext: '.png' })
  })

  it('fails closed with 503 before any admin user or env token is configured', async () => {
    const r = await req(ctx.baseUrl, '/api/admin/dashboard')
    assert.equal(r.status, 503)
  })

  it('provisions owner, authenticates via HttpOnly cookie, enforces CSRF, and invalidates on logout', async () => {
    ctx.api.db.prepare(
      'INSERT INTO admin_users (id, email, name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
    ).run('owner-1', 'owner@test.local', 'Owner Test', 'owner', hashPassword('OwnerPass!2026'), new Date().toISOString())

    // Unauthenticated now returns 401
    const unauth = await req(ctx.baseUrl, '/api/admin/dashboard')
    assert.equal(unauth.status, 401)

    // Wrong password returns 401
    const bad = await req(ctx.baseUrl, '/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'owner@test.local', password: 'WrongPassword' },
    })
    assert.equal(bad.status, 401)

    // Valid login sets HttpOnly SameSite=Lax cookie
    const login = await req(ctx.baseUrl, '/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'owner@test.local', password: 'OwnerPass!2026' },
    })
    assert.equal(login.status, 200)
    assert.match(login.setCookie || '', /HttpOnly/)
    assert.match(login.setCookie || '', /SameSite=Lax/)
    const ownerCookie = cookiePair(login.setCookie)

    // /me works
    const me = await req(ctx.baseUrl, '/api/admin/auth/me', { cookie: ownerCookie })
    assert.equal(me.status, 200)
    assert.equal(me.data.user.role, 'owner')

    // Missing CSRF header on cookie mutation is blocked with 403
    const noCsrf = await req(ctx.baseUrl, '/api/admin/settings', {
      method: 'PATCH',
      cookie: ownerCookie,
      csrf: false,
      body: { studioName: 'Bypass Attempt' },
    })
    assert.equal(noCsrf.status, 403)

    // Cannot deactivate last active owner
    const lastOwner = await req(ctx.baseUrl, '/api/admin/users/owner-1', {
      method: 'PATCH',
      cookie: ownerCookie,
      body: { isActive: false },
    })
    assert.equal(lastOwner.status, 409)

    // Logout clears session server-side
    const out = await req(ctx.baseUrl, '/api/admin/auth/logout', { method: 'POST', cookie: ownerCookie })
    assert.equal(out.status, 200)
    const afterOut = await req(ctx.baseUrl, '/api/admin/auth/me', { cookie: ownerCookie })
    assert.equal(afterOut.status, 401)
  })

  it('enforces backend RBAC across viewer, studio_manager, catalogue_manager, and owner', async () => {
    const ownerLogin = await req(ctx.baseUrl, '/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'owner@test.local', password: 'OwnerPass!2026' },
    })
    const ownerCookie = cookiePair(ownerLogin.setCookie)

    // Create 3 role users
    for (const [role, email] of [
      ['studio_manager', 'manager@test.local'],
      ['catalogue_manager', 'catalog@test.local'],
      ['viewer', 'viewer@test.local'],
    ]) {
      const cr = await req(ctx.baseUrl, '/api/admin/users', {
        method: 'POST',
        cookie: ownerCookie,
        body: { name: role, email, role, password: 'RolePassword!2026' },
      })
      assert.equal(cr.status, 201)
    }

    const mgrCookie = cookiePair((await req(ctx.baseUrl, '/api/admin/auth/login', { method: 'POST', body: { email: 'manager@test.local', password: 'RolePassword!2026' } })).setCookie)
    const catCookie = cookiePair((await req(ctx.baseUrl, '/api/admin/auth/login', { method: 'POST', body: { email: 'catalog@test.local', password: 'RolePassword!2026' } })).setCookie)
    const viewCookie = cookiePair((await req(ctx.baseUrl, '/api/admin/auth/login', { method: 'POST', body: { email: 'viewer@test.local', password: 'RolePassword!2026' } })).setCookie)

    // Viewer cannot mutate products, appointments, or read users
    assert.equal((await req(ctx.baseUrl, '/api/admin/products', { method: 'POST', cookie: viewCookie, body: { title: 'No', slug: 'no-way', collectionSlug: 'bridal-lehengas' } })).status, 403)
    assert.equal((await req(ctx.baseUrl, '/api/admin/users', { cookie: viewCookie })).status, 403)

    // Studio manager can read appointments/customers, cannot write products or users
    assert.equal((await req(ctx.baseUrl, '/api/admin/appointments', { cookie: mgrCookie })).status, 200)
    assert.equal((await req(ctx.baseUrl, '/api/admin/customers', { cookie: mgrCookie })).status, 200)
    assert.equal((await req(ctx.baseUrl, '/api/admin/products', { method: 'POST', cookie: mgrCookie, body: { title: 'No', slug: 'mgr-no', collectionSlug: 'bridal-lehengas' } })).status, 403)
    assert.equal((await req(ctx.baseUrl, '/api/admin/users', { cookie: mgrCookie })).status, 403)

    // Catalogue manager can create products/collections, cannot read appointments or users
    assert.equal((await req(ctx.baseUrl, '/api/admin/appointments', { cookie: catCookie })).status, 403)
    assert.equal((await req(ctx.baseUrl, '/api/admin/users', { cookie: catCookie })).status, 403)
    const prodCreate = await req(ctx.baseUrl, '/api/admin/products', {
      method: 'POST',
      cookie: catCookie,
      body: { title: 'Velvet Ruby Lehenga', slug: 'velvet-ruby-lehenga', collectionSlug: 'bridal-lehengas', status: 'draft', description: 'Draft piece' },
    })
    assert.equal(prodCreate.status, 201)

    // Draft product is NOT exposed publicly and NOT accepted by booking API
    const pubBefore = await req(ctx.baseUrl, '/api/public/catalog')
    assert.equal(pubBefore.data.products.some((p) => p.slug === 'velvet-ruby-lehenga'), false)
    const bookDraft = await req(ctx.baseUrl, '/api/appointments', {
      method: 'POST',
      body: { name: 'Asha Test', phone: '+919876543210', occasion: 'Wedding', preferredDate: '2027-02-15', productSlugs: ['velvet-ruby-lehenga'] },
    })
    assert.equal(bookDraft.status, 400)

    // Upload media: reject spoofed image, accept real PNG, enforce delete protection when referenced
    const badUpload = await req(ctx.baseUrl, '/api/admin/media', {
      method: 'POST',
      cookie: catCookie,
      body: { dataBase64: Buffer.from('fake jpeg bytes').toString('base64'), altText: 'spoof' },
    })
    assert.equal(badUpload.status, 400)

    const goodUpload = await req(ctx.baseUrl, '/api/admin/media', {
      method: 'POST',
      cookie: catCookie,
      body: { dataBase64: `data:image/png;base64,${VALID_PNG_BASE64}`, altText: 'Swatch test' },
    })
    assert.equal(goodUpload.status, 201)
    const asset = goodUpload.data.asset
    const served = await req(ctx.baseUrl, asset.url)
    assert.equal(served.status, 200)
    assert.equal(served.headers.get('content-type'), 'image/png')

    // Publish product referencing uploaded media -> public catalog + booking API accept it
    const pubPatch = await req(ctx.baseUrl, '/api/admin/products/velvet-ruby-lehenga', {
      method: 'PATCH',
      cookie: catCookie,
      body: { status: 'published', image: asset.url, priceMode: 'fixed', priceAmount: 85000 },
    })
    assert.equal(pubPatch.status, 200)

    const pubAfter = await req(ctx.baseUrl, '/api/public/catalog')
    const syncedProd = pubAfter.data.products.find((p) => p.slug === 'velvet-ruby-lehenga')
    assert.ok(syncedProd)
    assert.equal(syncedProd.pricing.amount, 85000)

    const bookLive = await req(ctx.baseUrl, '/api/appointments', {
      method: 'POST',
      body: { name: '=Formula Name', phone: '+919876543210', occasion: 'Wedding', preferredDate: '2027-02-15', productSlugs: ['velvet-ruby-lehenga'] },
    })
    assert.equal(bookLive.status, 201)
    assert.equal(bookLive.data.appointment.products[0].slug, 'velvet-ruby-lehenga')

    // Cannot delete referenced media (409)
    assert.equal((await req(ctx.baseUrl, `/api/admin/media/${asset.id}`, { method: 'DELETE', cookie: catCookie })).status, 409)

    // Unlink media then delete succeeds
    await req(ctx.baseUrl, '/api/admin/products/velvet-ruby-lehenga', { method: 'PATCH', cookie: catCookie, body: { image: '' } })
    assert.equal((await req(ctx.baseUrl, `/api/admin/media/${asset.id}`, { method: 'DELETE', cookie: catCookie })).status, 200)

    // CSV export neutralizes leading = in customer name
    const csvRes = await req(ctx.baseUrl, '/api/admin/exports/appointments.csv', { cookie: mgrCookie })
    assert.equal(csvRes.status, 200)
    assert.match(csvRes.data, /'=Formula Name/)

    // Audit logs never store plaintext passwords
    const logs = await req(ctx.baseUrl, '/api/admin/audit-logs?limit=200', { cookie: ownerCookie })
    assert.equal(logs.status, 200)
    assert.ok(logs.data.logs.length > 0)
    const dump = JSON.stringify(logs.data.logs)
    assert.equal(dump.includes('OwnerPass!2026'), false)
    assert.equal(dump.includes('RolePassword!2026'), false)

    // Phase 19 security hardening checks
    assert.equal(logs.headers.get('x-frame-options'), 'DENY')
    assert.equal(logs.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')

    const xssProd = await req(ctx.baseUrl, '/api/admin/products/velvet-ruby-lehenga', {
      method: 'PATCH',
      cookie: catCookie,
      body: { image: 'javascript:alert(1)' },
    })
    assert.equal(xssProd.status, 400)

    const protoRel = await req(ctx.baseUrl, '/api/admin/collections/bridal-lehengas', {
      method: 'PATCH',
      cookie: catCookie,
      body: { image: '//evil.example/img.png' },
    })
    assert.equal(protoRel.status, 400)

    const badPct = await req(ctx.baseUrl, '/api/admin/products/%E0%A4%A', {
      method: 'PATCH',
      cookie: catCookie,
      body: { title: 'x' },
    })
    assert.equal(badPct.status, 400)

    const sqli = await req(ctx.baseUrl, "/api/admin/appointments?q=' OR 1=1 --", { cookie: mgrCookie })
    assert.equal(sqli.status, 200)
    assert.equal(sqli.data.appointments.length, 0)

    const badEmailSettings = await req(ctx.baseUrl, '/api/admin/settings', {
      method: 'PATCH',
      cookie: ownerCookie,
      body: { verifiedEmail: 'not-an-email' },
    })
    assert.equal(badEmailSettings.status, 400)
  })
})
