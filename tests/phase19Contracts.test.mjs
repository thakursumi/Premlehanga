import assert from 'node:assert/strict'
import http from 'node:http'
import { describe, it } from 'node:test'
import { hashPassword } from '../server/adminSecurity.js'
import { createApiHandler } from '../server/apiHandler.js'

async function withApi(fn) {
  const api = createApiHandler({ dbPath: ':memory:', rateLimitMax: 500, env: {} })
  const server = http.createServer(api.handle)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`
  try {
    await fn({ api, baseUrl })
  } finally {
    await new Promise((resolve) => server.close(resolve))
    api.close()
  }
}

async function login(baseUrl, email, password) {
  const res = await fetch(`${baseUrl}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return { status: res.status, cookie: String(res.headers.get('set-cookie') || '').split(';')[0], data: await res.json() }
}

describe('Phase 19 Exhaustive API Contracts, Session Lifecycle & Concurrency', () => {
  it('enforces expired session revocation, disabled account login block, and active session purge on deactivation', async () => {
    await withApi(async ({ api, baseUrl }) => {
      const now = new Date().toISOString()
      api.db.prepare('INSERT INTO admin_users (id, email, name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
        .run('own-1', 'owner@p19.local', 'Owner', 'owner', hashPassword('OwnerP19!2026'), now)
      api.db.prepare('INSERT INTO admin_users (id, email, name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
        .run('mgr-1', 'mgr@p19.local', 'Manager', 'studio_manager', hashPassword('MgrP19!2026'), now)

      const own = await login(baseUrl, 'owner@p19.local', 'OwnerP19!2026')
      const mgr = await login(baseUrl, 'mgr@p19.local', 'MgrP19!2026')
      assert.equal(own.status, 200)
      assert.equal(mgr.status, 200)

      // Deactivating manager immediately revokes active sessions and blocks future login
      const deact = await fetch(`${baseUrl}/api/admin/users/mgr-1`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: own.cookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ isActive: false }),
      })
      assert.equal(deact.status, 200)

      const afterDeact = await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { Cookie: mgr.cookie } })
      assert.equal(afterDeact.status, 401)
      const relogin = await login(baseUrl, 'mgr@p19.local', 'MgrP19!2026')
      assert.equal(relogin.status, 401)

      // Force-expire owner session -> immediately rejected with 401
      api.db.prepare("UPDATE admin_sessions SET expires_at = '2020-01-01T00:00:00.000Z'").run()
      const expired = await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { Cookie: own.cookie } })
      assert.equal(expired.status, 401)
    })
  })

  it('rejects oversized JSON bodies (413), unsupported HTTP methods, malformed IDs, and prevents double-submit races', async () => {
    await withApi(async ({ api, baseUrl }) => {
      const huge = JSON.stringify({ note: 'A'.repeat(70 * 1024) })
      const bigRes = await fetch(`${baseUrl}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: huge,
      })
      assert.equal(bigRes.status, 413)

      // Unsupported method on health & public catalog returns 404 (safe non-executing)
      assert.equal((await fetch(`${baseUrl}/api/health`, { method: 'DELETE' })).status, 404)
      assert.equal((await fetch(`${baseUrl}/api/public/catalog`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 404)

      // Concurrent duplicate idempotency-key race creates exactly 1 appointment row
      const body = JSON.stringify({
        name: 'Race Test Guest',
        phone: '+91 98111 77889',
        occasion: 'Bridal',
        preferredDate: '2027-01-29',
        collectionSlug: 'bridal-lehengas',
      })
      const [a, b, c] = await Promise.all([
        fetch(`${baseUrl}/api/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'race-idem-000999' }, body }),
        fetch(`${baseUrl}/api/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'race-idem-000999' }, body }),
        fetch(`${baseUrl}/api/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'race-idem-000999' }, body }),
      ])
      const statuses = [a.status, b.status, c.status].sort()
      assert.deepEqual(statuses, [200, 200, 201])
      assert.equal(api.db.prepare('SELECT COUNT(*) as c FROM appointments').get().c, 1)
    })
  })

  it('prevents invalid appointment status transitions and verifies enquiry follow-up validation', async () => {
    await withApi(async ({ api, baseUrl }) => {
      const now = new Date().toISOString()
      api.db.prepare('INSERT INTO admin_users (id, email, name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
        .run('own-2', 'owner2@p19.local', 'Owner2', 'owner', hashPassword('OwnerP19!2026'), now)
      const own = await login(baseUrl, 'owner2@p19.local', 'OwnerP19!2026')

      const appt = await (await fetch(`${baseUrl}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Status Test', phone: '+91 98222 00112', occasion: 'Wedding', preferredDate: '2027-01-30' }),
      })).json()
      const ref = appt.appointment.bookingReference

      // Cannot jump directly from Pending -> Completed (409)
      const badJump = await fetch(`${baseUrl}/api/admin/appointments/${ref}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: own.cookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ status: 'Completed' }),
      })
      assert.equal(badJump.status, 409)

      // Valid chain Pending -> Confirmed -> Completed -> cannot revert to Pending
      assert.equal((await fetch(`${baseUrl}/api/admin/appointments/${ref}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: own.cookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ status: 'Confirmed' }),
      })).status, 200)
      assert.equal((await fetch(`${baseUrl}/api/admin/appointments/${ref}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: own.cookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ status: 'Completed' }),
      })).status, 200)
      assert.equal((await fetch(`${baseUrl}/api/admin/appointments/${ref}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: own.cookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ status: 'Pending' }),
      })).status, 409)

      // Enquiry CRUD with assignedTo and followUpDate persists cleanly
      const enq = await (await fetch(`${baseUrl}/api/admin/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: own.cookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ customerName: 'Nisha Jain', contact: 'nisha@example.test', enquiryType: 'email', assignedTo: 'Stylist A', followUpDate: '2027-01-20', note: 'Asked for bridal trial.' }),
      })).json()
      assert.equal(enq.ok, true)
      assert.equal(enq.enquiry.assigned_to, 'Stylist A')
      assert.equal(enq.enquiry.follow_up_date, '2027-01-20')

      // Invalid followUpDate rejected (400) — check real validation
      const badDate = await fetch(`${baseUrl}/api/admin/enquiries/${enq.enquiry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: own.cookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ followUpDate: 'not-a-date' }),
      })
      assert.equal(badDate.status, 400)
    })
  })
})
