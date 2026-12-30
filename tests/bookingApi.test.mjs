import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { createApiHandler } from '../server/apiHandler.js'

const ADMIN_TOKEN = 'test-admin-token-0123456789abcdef'

async function withServer(options, fn) {
  const prev = process.env.APPOINTMENT_ADMIN_TOKEN
  if (options.adminToken === null) delete process.env.APPOINTMENT_ADMIN_TOKEN
  else process.env.APPOINTMENT_ADMIN_TOKEN = options.adminToken || ADMIN_TOKEN

  const api = createApiHandler({ dbPath: ':memory:', rateLimitMax: options.rateLimitMax || 100 })
  const server = http.createServer((req, res) => api.handle(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    await fn({ baseUrl, api })
  } finally {
    await new Promise((resolve) => server.close(resolve))
    api.close()
    if (prev === undefined) delete process.env.APPOINTMENT_ADMIN_TOKEN
    else process.env.APPOINTMENT_ADMIN_TOKEN = prev
  }
}

async function reqJson(baseUrl, path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, data: await res.json() }
}

const VALID_FUTURE_DATE = '2027-01-12' // Tuesday

test('health and unconfigured availability default to preferred_date mode without fake slots', async () => {
  await withServer({}, async ({ baseUrl }) => {
    const health = await reqJson(baseUrl, '/api/health')
    assert.equal(health.status, 200)
    assert.equal(health.data.database, 'sqlite')
    assert.equal(health.data.liveSlotsConfigured, false)

    const avail = await reqJson(baseUrl, `/api/availability?date=${VALID_FUTURE_DATE}`)
    assert.equal(avail.status, 200)
    assert.equal(avail.data.availability.isLiveSlotsConfigured, false)
    assert.equal(avail.data.availability.slots.length, 0)
  })
})

test('server-side validation rejects whitespace, alphabetical phone, bad email, past date, unknown products/collections, and unsolicited timeSlot', async () => {
  await withServer({}, async ({ baseUrl }) => {
    const bad = await reqJson(baseUrl, '/api/appointments', {
      method: 'POST',
      body: {
        name: '   ',
        phone: 'not-a-phone',
        email: 'bad-email',
        occasion: '   ',
        preferredDate: '2020-01-01',
        timeSlot: '11:00',
        collectionSlug: 'fake-collection',
        productSlugs: ['non-existent-sku'],
      },
    })
    assert.equal(bad.status, 400)
    assert.ok(bad.data.fields.name)
    assert.ok(bad.data.fields.phone)
    assert.ok(bad.data.fields.email)
    assert.ok(bad.data.fields.occasion)
    assert.ok(bad.data.fields.date)
    assert.ok(bad.data.fields.timeSlot)
    assert.ok(bad.data.fields.collection)
    assert.ok(bad.data.fields.productSlugs)
  })
})

test('valid appointment persists in SQLite, supports idempotency replay, records pending_provider notifications, and enforces secure lookup', async () => {
  await withServer({}, async ({ baseUrl, api }) => {
    const payload = {
      name: '  Asha   Mehta  ',
      phone: '  +1 (415) 555-0199  ',
      email: 'ASHA@Example.com',
      occasion: '  Wedding  ',
      preferredDate: VALID_FUTURE_DATE,
      collectionSlug: 'bridal-lehengas',
      productSlugs: ['crimson-bridal-ensemble', 'ivory-embroidered-lehenga'],
      note: 'Prefer late afternoon call.',
    }

    const first = await reqJson(baseUrl, '/api/appointments', {
      method: 'POST',
      body: payload,
      headers: { 'Idempotency-Key': 'idem-key-0001-test' },
    })
    assert.equal(first.status, 201)
    assert.equal(first.data.appointment.status, 'Pending')
    assert.match(first.data.appointment.bookingReference, /^PLS-\d{8}-[A-Z2-9]{6}$/)
    assert.ok(first.data.lookupToken)
    assert.equal(first.data.appointment.products.length, 2)
    assert.equal(first.data.notificationStatus, 'pending_provider')

    // Replay returns same appointment without creating duplicate row
    const replay = await reqJson(baseUrl, '/api/appointments', {
      method: 'POST',
      body: payload,
      headers: { 'Idempotency-Key': 'idem-key-0001-test' },
    })
    assert.equal(replay.status, 200)
    assert.equal(replay.data.idempotentReplay, true)
    assert.equal(replay.data.appointment.bookingReference, first.data.appointment.bookingReference)

    const countRow = api.db.prepare('SELECT COUNT(*) as c FROM appointments').get()
    assert.equal(countRow.c, 1)

    const notifRows = api.db.prepare('SELECT status FROM notification_events').all()
    assert.equal(notifRows.length, 2)
    assert.ok(notifRows.every((r) => r.status === 'pending_provider'))

    // Ref alone rejected (400) and wrong phone rejected (404)
    const refOnly = await reqJson(baseUrl, '/api/appointments/lookup', {
      method: 'POST',
      body: { bookingReference: first.data.appointment.bookingReference },
    })
    assert.equal(refOnly.status, 400)

    const wrongPhone = await reqJson(baseUrl, '/api/appointments/lookup', {
      method: 'POST',
      body: { bookingReference: first.data.appointment.bookingReference, phone: '+91 99999 00000' },
    })
    assert.equal(wrongPhone.status, 404)

    // Lookup via token succeeds & masks phone
    const lookupOk = await reqJson(baseUrl, '/api/appointments/lookup', {
      method: 'POST',
      body: { bookingReference: first.data.appointment.bookingReference, lookupToken: first.data.lookupToken },
    })
    assert.equal(lookupOk.status, 200)
    assert.ok(lookupOk.data.appointment.phoneMasked.includes('•'))

    // Reschedule & Cancel transitions
    const resched = await reqJson(baseUrl, '/api/appointments/reschedule', {
      method: 'POST',
      body: {
        bookingReference: first.data.appointment.bookingReference,
        phone: '+1 415 555 0199',
        preferredDate: '2027-01-19',
      },
    })
    assert.equal(resched.status, 200)
    assert.equal(resched.data.appointment.status, 'Rescheduled')

    const cancel = await reqJson(baseUrl, '/api/appointments/cancel', {
      method: 'POST',
      body: {
        bookingReference: first.data.appointment.bookingReference,
        lookupToken: first.data.lookupToken,
      },
    })
    assert.equal(cancel.status, 200)
    assert.equal(cancel.data.appointment.status, 'Cancelled')

    // Invalid transition after cancellation rejected (409)
    const cancelAgain = await reqJson(baseUrl, '/api/appointments/cancel', {
      method: 'POST',
      body: {
        bookingReference: first.data.appointment.bookingReference,
        lookupToken: first.data.lookupToken,
      },
    })
    assert.equal(cancelAgain.status, 409)
  })
})

test('live slot availability enforces capacity atomically under concurrent bookings', async () => {
  await withServer({}, async ({ baseUrl }) => {
    const patch = await reqJson(baseUrl, '/api/admin/availability', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
      body: {
        isLiveSlotsConfigured: true,
        workingDays: [1, 2, 3, 4, 5, 6],
        openTime: '11:00',
        closeTime: '13:00',
        slotIntervalMinutes: 60,
        durationMinutes: 60,
        slotCapacity: 1,
        pendingReservesCapacity: true,
      },
    })
    assert.equal(patch.status, 200)
    assert.equal(patch.data.availability.isLiveSlotsConfigured, true)

    const avail = await reqJson(baseUrl, `/api/availability?date=${VALID_FUTURE_DATE}`)
    assert.equal(avail.data.availability.slots.length, 2)
    assert.equal(avail.data.availability.slots[0].time, '11:00')

    const makeBody = (idx) => ({
      name: `Guest ${idx}`,
      phone: `+91 98765 4321${idx}`,
      occasion: 'Wedding',
      preferredDate: VALID_FUTURE_DATE,
      timeSlot: '11:00',
    })

    const results = await Promise.all([
      reqJson(baseUrl, '/api/appointments', { method: 'POST', body: makeBody(1) }),
      reqJson(baseUrl, '/api/appointments', { method: 'POST', body: makeBody(2) }),
    ])
    const statuses = results.map((r) => r.status).sort()
    assert.deepEqual(statuses, [201, 409])
    const rejected = results.find((r) => r.status === 409)
    assert.equal(rejected.data.code, 'SLOT_FULL')
  })
})

test('admin routes fail closed when token unset or wrong and succeed with valid bearer token', async () => {
  await withServer({ adminToken: null }, async ({ baseUrl }) => {
    const unconfigured = await reqJson(baseUrl, '/api/admin/appointments')
    assert.equal(unconfigured.status, 503)
  })

  await withServer({}, async ({ baseUrl }) => {
    const noAuth = await reqJson(baseUrl, '/api/admin/appointments')
    assert.equal(noAuth.status, 401)

    const wrongAuth = await reqJson(baseUrl, '/api/admin/appointments', {
      headers: { Authorization: 'Bearer wrong-token-0123456789abcdef' },
    })
    assert.equal(wrongAuth.status, 401)

    const created = await reqJson(baseUrl, '/api/appointments', {
      method: 'POST',
      body: { name: 'Riya Shah', phone: '+91 98111 22334', occasion: 'Reception', preferredDate: VALID_FUTURE_DATE },
    })
    const list = await reqJson(baseUrl, '/api/admin/appointments?status=Pending', {
      headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
    })
    assert.equal(list.status, 200)
    assert.equal(list.data.counts.Pending, 1)

    const confirm = await reqJson(baseUrl, `/api/admin/appointments/${created.data.appointment.bookingReference}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
      body: { status: 'Confirmed', reason: 'Studio verified slot' },
    })
    assert.equal(confirm.status, 200)
    assert.equal(confirm.data.appointment.status, 'Confirmed')
    assert.equal(confirm.data.appointment.history.length, 2)
  })
})

test('malformed JSON returns 400 and rate limiter returns 429', async () => {
  await withServer({ rateLimitMax: 2 }, async ({ baseUrl }) => {
    const rawBad = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid',
    })
    assert.equal(rawBad.status, 400)

    const s2 = await reqJson(baseUrl, '/api/appointments', { method: 'POST', body: {} })
    assert.equal(s2.status, 400)

    const s3 = await reqJson(baseUrl, '/api/appointments', { method: 'POST', body: {} })
    assert.equal(s3.status, 429)
  })
})
