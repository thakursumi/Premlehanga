import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import http from 'node:http'
import { describe, it } from 'node:test'
import { hashPassword } from '../server/adminSecurity.js'
import { createApiHandler } from '../server/apiHandler.js'
import { redactSecrets } from '../server/notificationProviders.js'
import { localDateTimeToUtcIso } from '../server/notificationService.js'

const TEST_CRON_SECRET = 'cron-secret-0123456789abcdef0123'
const TEST_WA_SECRET = 'wa-app-secret-for-unit-test-only'
const TEST_WA_VERIFY = 'wa-verify-token-test'
const TEST_RESEND_SECRET_RAW = Buffer.from('unit-test-svix-signing-key-32b!!')
const TEST_RESEND_SECRET = `whsec_${TEST_RESEND_SECRET_RAW.toString('base64')}`

function makeConfiguredEnv(extra = {}) {
  return {
    CRON_SECRET: TEST_CRON_SECRET,
    RESEND_API_KEY: 're_unit_test_secret_key_xyz',
    RESEND_FROM_EMAIL: 'Prem Studio <studio@example.test>',
    RESEND_WEBHOOK_SECRET: TEST_RESEND_SECRET,
    WHATSAPP_GRAPH_API_VERSION: 'v21.0',
    WHATSAPP_PHONE_NUMBER_ID: '123456789012345',
    WHATSAPP_ACCESS_TOKEN: 'EAAG_unit_test_secret_token_xyz',
    WHATSAPP_APP_SECRET: TEST_WA_SECRET,
    WHATSAPP_WEBHOOK_VERIFY_TOKEN: TEST_WA_VERIFY,
    WHATSAPP_TEMPLATE_LANGUAGE: 'en',
    WHATSAPP_TEMPLATE_REQUEST_RECEIVED: 'prem_request_received',
    WHATSAPP_TEMPLATE_CONFIRMED: 'prem_appt_confirmed',
    WHATSAPP_TEMPLATE_RESCHEDULED: 'prem_appt_rescheduled',
    WHATSAPP_TEMPLATE_CANCELLED: 'prem_appt_cancelled',
    WHATSAPP_TEMPLATE_REMINDER: 'prem_appt_reminder',
    WHATSAPP_TEMPLATE_STUDIO_APPOINTMENT: 'prem_studio_alert',
    STUDIO_NOTIFY_EMAIL: 'ops@example.test',
    ...extra,
  }
}

async function withApi({ env = {}, fetchImpl } = {}, fn) {
  const api = createApiHandler({ dbPath: ':memory:', rateLimitMax: 500, env, fetchImpl })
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

function seedUsers(db) {
  const now = new Date().toISOString()
  for (const [id, email, role] of [
    ['u-owner', 'owner@test.local', 'owner'],
    ['u-mgr', 'mgr@test.local', 'studio_manager'],
    ['u-cat', 'cat@test.local', 'catalogue_manager'],
    ['u-view', 'view@test.local', 'viewer'],
  ]) {
    db.prepare('INSERT INTO admin_users (id, email, name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
      .run(id, email, role, role, hashPassword('StrongPass!2026'), now)
  }
}

async function loginCookie(baseUrl, email) {
  const res = await fetch(`${baseUrl}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'StrongPass!2026' }),
  })
  return String(res.headers.get('set-cookie') || '').split(';')[0]
}

function signResendWebhook(rawBody, svixId, timestampSec) {
  const signed = `${svixId}.${timestampSec}.${rawBody}`
  const sig = crypto.createHmac('sha256', TEST_RESEND_SECRET_RAW).update(signed, 'utf8').digest('base64')
  return `v1,${sig}`
}

function signWhatsAppWebhook(rawBody) {
  const hex = crypto.createHmac('sha256', TEST_WA_SECRET).update(rawBody).digest('hex')
  return `sha256=${hex}`
}

describe('Phase 15 Notifications — Outbox, Providers, Reminders, Webhooks & Security', () => {
  it('computes accurate UTC reminder timestamps for Asia/Kolkata timezone', () => {
    const utcIso = localDateTimeToUtcIso('2027-02-10', '11:00', 'Asia/Kolkata')
    assert.equal(utcIso, '2027-02-10T05:30:00.000Z')
  })

  it('redacts provider secrets and bearer tokens from failure messages', () => {
    const env = makeConfiguredEnv()
    const raw = `Error calling API with Bearer ${env.RESEND_API_KEY} and ${env.WHATSAPP_ACCESS_TOKEN}`
    const clean = redactSecrets(raw, env)
    assert.equal(clean.includes(env.RESEND_API_KEY), false)
    assert.equal(clean.includes(env.WHATSAPP_ACCESS_TOKEN), false)
    assert.ok(clean.includes('[REDACTED]'))
  })

  it('keeps unconfigured channels honestly Pending without burning retries and hides public WhatsApp number', async () => {
    await withApi({ env: {} }, async ({ api, baseUrl }) => {
      const cat = await (await fetch(`${baseUrl}/api/public/catalog`)).json()
      assert.equal(cat.settings.whatsappEnquiry.enabled, false)
      assert.equal(cat.settings.whatsappEnquiry.url, null)

      const apptRes = await fetch(`${baseUrl}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Priya Nair',
          phone: '+91 98200 11223',
          email: 'priya@example.test',
          occasion: 'Wedding',
          preferredDate: '2027-01-22',
          collectionSlug: 'bridal-lehengas',
        }),
      })
      assert.equal(apptRes.status, 201)

      const jobs = api.db.prepare('SELECT channel, status, failure_category, attempt_count FROM notification_outbox').all()
      assert.equal(jobs.length, 2) // customer WA + customer email (no invented studio email!)
      assert.ok(jobs.every((j) => j.status === 'Pending' && j.failure_category === 'missing_credentials'))

      // Worker run leaves jobs Pending with 0 attempts burned
      const summary = await api.notifications.processDueNotifications()
      assert.equal(summary.deferredMissingCreds, 2)
      const after = api.db.prepare('SELECT status, attempt_count FROM notification_outbox').all()
      assert.ok(after.every((j) => j.status === 'Pending' && j.attempt_count === 0))

      // Cron endpoint fails closed 503 when CRON_SECRET unset
      const cron = await fetch(`${baseUrl}/api/jobs/notifications/process`, { method: 'POST' })
      assert.equal(cron.status, 503)
    })
  })

  it('handles full lifecycle automation, reminder scheduling/cancellation, mock Resend/WhatsApp sends, idempotency, and concurrent worker safety', async () => {
    const calls = []
    const mockFetch = async (url, init) => {
      calls.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body || '{}') })
      if (String(url).includes('api.resend.com/emails')) {
        return new Response(JSON.stringify({ id: `em_${calls.length}` }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (String(url).includes('graph.facebook.com')) {
        return new Response(JSON.stringify({ messages: [{ id: `wamid.${calls.length}` }] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (String(url).includes('api.resend.com/domains')) {
        return new Response(JSON.stringify({ data: [{ name: 'example.test', status: 'verified' }] }), { status: 200 })
      }
      return new Response('{}', { status: 200 })
    }

    await withApi({ env: makeConfiguredEnv(), fetchImpl: mockFetch }, async ({ api, baseUrl }) => {
      seedUsers(api.db)
      const ownerCookie = await loginCookie(baseUrl, 'owner@test.local')

      // Create appointment with idempotency key — replay must not duplicate outbox jobs
      const payload = {
        name: 'Ananya Verma',
        phone: '+91 98100 55667',
        email: 'ananya@example.test',
        occasion: 'Bridal',
        preferredDate: '2027-01-28',
        collectionSlug: 'bridal-lehengas',
      }
      const r1 = await (await fetch(`${baseUrl}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'notif-idem-123456' },
        body: JSON.stringify(payload),
      })).json()
      const r2 = await (await fetch(`${baseUrl}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'notif-idem-123456' },
        body: JSON.stringify(payload),
      })).json()
      assert.equal(r1.appointment.bookingReference, r2.appointment.bookingReference)

      // 3 jobs: customer WA, customer email, studio alert email
      const initialJobs = api.db.prepare('SELECT event_type, channel, status FROM notification_outbox').all()
      assert.equal(initialJobs.length, 3)

      // Concurrent worker runs must claim each job exactly once (no double send)
      const [w1, w2] = await Promise.all([
        api.notifications.processDueNotifications({ workerId: 'w1', limit: 10 }),
        api.notifications.processDueNotifications({ workerId: 'w2', limit: 10 }),
      ])
      assert.equal(w1.accepted + w2.accepted, 3)

      // Confirm exact Resend Idempotency-Key + HTML/text + WhatsApp template payload
      const resendCall = calls.find((c) => c.url.includes('api.resend.com/emails') && c.body.to[0] === 'ananya@example.test')
      assert.ok(resendCall.headers['Idempotency-Key'])
      assert.match(resendCall.body.subject, /request received/i)
      assert.match(resendCall.body.html, /#3B0C1D/)
      assert.ok(resendCall.body.text.includes('Pending confirmation'))

      const waCall = calls.find((c) => c.url.includes('graph.facebook.com'))
      assert.equal(waCall.body.to, '919810055667')
      assert.equal(waCall.body.type, 'template')
      assert.equal(waCall.body.template.name, 'prem_request_received')

      // Confirm appointment -> creates confirmation events + Scheduled future reminders
      const confirmRes = await fetch(`${baseUrl}/api/admin/appointments/${r1.appointment.bookingReference}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie, 'X-Requested-With': 'PremAdmin' },
        body: JSON.stringify({ status: 'Confirmed', reason: 'Verified slot' }),
      })
      assert.equal(confirmRes.status, 200)
      const remindersAfterConfirm = api.db.prepare("SELECT status, scheduled_for FROM notification_outbox WHERE event_type = 'appointment_reminder'").all()
      assert.equal(remindersAfterConfirm.length, 2)
      assert.ok(remindersAfterConfirm.every((r) => r.status === 'Scheduled'))

      // Reschedule cancels old reminders & schedules new ones
      await fetch(`${baseUrl}/api/appointments/reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingReference: r1.appointment.bookingReference,
          lookupToken: r1.lookupToken,
          preferredDate: '2027-02-04',
        }),
      })
      const cancelledOld = api.db.prepare("SELECT COUNT(*) as c FROM notification_outbox WHERE event_type = 'appointment_reminder' AND status = 'Cancelled'").get().c
      assert.equal(cancelledOld, 2)

      // Cancel cancels any remaining scheduled reminders
      await fetch(`${baseUrl}/api/appointments/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingReference: r1.appointment.bookingReference,
          lookupToken: r1.lookupToken,
        }),
      })
      const activeReminders = api.db.prepare("SELECT COUNT(*) as c FROM notification_outbox WHERE event_type = 'appointment_reminder' AND status IN ('Pending','Scheduled')").get().c
      assert.equal(activeReminders, 0)

      // Cron endpoint accepts valid secret (401 on wrong secret)
      assert.equal((await fetch(`${baseUrl}/api/jobs/notifications/process`, { method: 'POST', headers: { Authorization: 'Bearer wrong' } })).status, 401)
      const cronOk = await fetch(`${baseUrl}/api/jobs/notifications/process`, { method: 'POST', headers: { Authorization: `Bearer ${TEST_CRON_SECRET}` } })
      assert.equal(cronOk.status, 200)

      // Stale worker lease recovery
      const stuckJob = api.db.prepare("SELECT id FROM notification_outbox WHERE status = 'Pending' LIMIT 1").get()
      if (stuckJob) {
        const oldIso = new Date(Date.now() - 10 * 60_000).toISOString()
        api.db.prepare("UPDATE notification_outbox SET status = 'Processing', locked_at = ?, locked_by = 'dead-worker' WHERE id = ?").run(oldIso, stuckJob.id)
        const recovered = await api.notifications.processDueNotifications({ workerId: 'fresh-worker' })
        assert.ok(recovered.accepted >= 1)
      }

      // Live provider verification check uses probe API instead of blindly reporting Connected
      const statusCheck = await (await fetch(`${baseUrl}/api/admin/notifications/status?live=true`, { headers: { Cookie: ownerCookie } })).json()
      assert.equal(statusCheck.providers.email.status, 'Operational')
    })
  })

  it('classifies retryable vs permanent failures without rolling back appointments', async () => {
    let mode = '429'
    const failingFetch = async () => {
      if (mode === '429') return new Response(JSON.stringify({ message: 'Rate limited' }), { status: 429 })
      if (mode === '401') return new Response(JSON.stringify({ message: 'Invalid API key' }), { status: 401 })
      if (mode === 'timeout') {
        const err = new Error('aborted')
        err.name = 'AbortError'
        throw err
      }
      return new Response('{}', { status: 500 })
    }

    await withApi({ env: makeConfiguredEnv({ WHATSAPP_ACCESS_TOKEN: '' }), fetchImpl: failingFetch }, async ({ api, baseUrl }) => {
      const apptRes = await fetch(`${baseUrl}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Kavya Rao',
          phone: '+91 98111 44556',
          email: 'kavya@example.test',
          occasion: 'Reception',
          preferredDate: '2027-02-10',
        }),
      })
      assert.equal(apptRes.status, 201) // Appointment succeeded despite provider failure!

      await api.notifications.processDueNotifications()
      const job429 = api.db.prepare("SELECT status, failure_category, retryable, next_retry_at FROM notification_outbox WHERE channel='email' AND recipient_role='customer'").get()
      assert.equal(job429.status, 'Failed')
      assert.equal(job429.failure_category, 'rate_limited')
      assert.equal(job429.retryable, 1)
      assert.ok(job429.next_retry_at)

      // Force retry window open -> 401 permanent failure stops retries
      mode = '401'
      api.db.prepare("UPDATE notification_outbox SET next_retry_at = ? WHERE channel='email'").run(new Date(Date.now() - 1000).toISOString())
      await api.notifications.processDueNotifications()
      const job401 = api.db.prepare("SELECT status, failure_category, retryable FROM notification_outbox WHERE channel='email' AND recipient_role='customer'").get()
      assert.equal(job401.failure_category, 'invalid_credentials')
      assert.equal(job401.retryable, 0)
    })
  })

  it('verifies webhook challenges/signatures, deduplicates events, and ignores out-of-order downgrades', async () => {
    await withApi({ env: makeConfiguredEnv() }, async ({ api, baseUrl }) => {
      const now = new Date().toISOString()
      api.db.prepare(`
        INSERT INTO notification_outbox (
          id, dedupe_key, event_type, channel, recipient_role, recipient_address, template_id,
          status, provider, provider_message_id, scheduled_for, created_at, updated_at
        ) VALUES ('n-wa-1', 'dk-wa-1', 'appointment_confirmed', 'whatsapp', 'customer', '+919876543210', 'prem_appt_confirmed', 'Accepted by Provider', 'whatsapp_cloud', 'wamid.TEST1', ?, ?, ?)
      `).run(now, now, now)
      api.db.prepare(`
        INSERT INTO notification_outbox (
          id, dedupe_key, event_type, channel, recipient_role, recipient_address, template_id,
          status, provider, provider_message_id, scheduled_for, created_at, updated_at
        ) VALUES ('n-em-1', 'dk-em-1', 'appointment_confirmed', 'email', 'customer', 'a@example.test', 'appointment_confirmed', 'Accepted by Provider', 'resend', 'em_TEST1', ?, ?, ?)
      `).run(now, now, now)

      // WhatsApp GET verification challenge
      const badChallenge = await fetch(`${baseUrl}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345`)
      assert.equal(badChallenge.status, 403)
      const okChallenge = await fetch(`${baseUrl}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=${TEST_WA_VERIFY}&hub.challenge=98765`)
      assert.equal(okChallenge.status, 200)
      assert.equal(await okChallenge.text(), '98765')

      // WhatsApp POST invalid signature rejected
      const waPayload = JSON.stringify({
        entry: [{ changes: [{ value: { statuses: [{ id: 'wamid.TEST1', status: 'delivered', timestamp: String(Math.floor(Date.now() / 1000)) }] } }] }],
      })
      assert.equal((await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': 'sha256=' + '0'.repeat(64) },
        body: waPayload,
      })).status, 403)

      // Valid WhatsApp delivered webhook updates status & delivered_at
      const waOk = await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': signWhatsAppWebhook(waPayload) },
        body: waPayload,
      })
      assert.equal(waOk.status, 200)
      const rowWa = api.db.prepare("SELECT status, delivered_at FROM notification_outbox WHERE id='n-wa-1'").get()
      assert.equal(rowWa.status, 'Delivered')
      assert.ok(rowWa.delivered_at)

      // Duplicate webhook ignored
      const waDup = await (await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': signWhatsAppWebhook(waPayload) },
        body: waPayload,
      })).json()
      assert.equal(waDup.outcomes[0], 'duplicate')

      // Out-of-order downgrade ('sent' after 'delivered') ignored
      const stalePayload = JSON.stringify({
        entry: [{ changes: [{ value: { statuses: [{ id: 'wamid.TEST1', status: 'sent', timestamp: String(Math.floor(Date.now() / 1000) - 60) }] } }] }],
      })
      const waStale = await (await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': signWhatsAppWebhook(stalePayload) },
        body: stalePayload,
      })).json()
      assert.equal(waStale.outcomes[0], 'ignored_out_of_order')
      assert.equal(api.db.prepare("SELECT status FROM notification_outbox WHERE id='n-wa-1'").get().status, 'Delivered')

      // Resend webhook: stale replay rejected, valid signature processed
      const nowSec = Math.floor(Date.now() / 1000)
      const emBody = JSON.stringify({ type: 'email.delivered', created_at: now, data: { email_id: 'em_TEST1' } })
      const replayRes = await fetch(`${baseUrl}/api/webhooks/resend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'svix-id': 'msg_replay',
          'svix-timestamp': String(nowSec - 600),
          'svix-signature': signResendWebhook(emBody, 'msg_replay', nowSec - 600),
        },
        body: emBody,
      })
      assert.equal(replayRes.status, 401)

      const emOk = await fetch(`${baseUrl}/api/webhooks/resend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'svix-id': 'msg_ok_1',
          'svix-timestamp': String(nowSec),
          'svix-signature': signResendWebhook(emBody, 'msg_ok_1', nowSec),
        },
        body: emBody,
      })
      assert.equal(emOk.status, 200)
      assert.equal(api.db.prepare("SELECT status FROM notification_outbox WHERE id='n-em-1'").get().status, 'Delivered')
    })
  })

  it('enforces RBAC on /api/admin/notifications endpoints and enables verified public WhatsApp only when configured', async () => {
    await withApi({ env: {} }, async ({ api, baseUrl }) => {
      seedUsers(api.db)
      const owner = await loginCookie(baseUrl, 'owner@test.local')
      const mgr = await loginCookie(baseUrl, 'mgr@test.local')
      const cat = await loginCookie(baseUrl, 'cat@test.local')
      const view = await loginCookie(baseUrl, 'view@test.local')

      // catalogue_manager blocked
      assert.equal((await fetch(`${baseUrl}/api/admin/notifications`, { headers: { Cookie: cat } })).status, 403)
      // viewer can read, cannot edit settings or trigger worker
      assert.equal((await fetch(`${baseUrl}/api/admin/notifications`, { headers: { Cookie: view } })).status, 200)
      assert.equal((await fetch(`${baseUrl}/api/admin/notifications/settings`, { method: 'PATCH', headers: { Cookie: view, 'X-Requested-With': 'PremAdmin', 'Content-Type': 'application/json' }, body: '{}' })).status, 403)
      // studio_manager can read, cannot change owner-only notification settings
      assert.equal((await fetch(`${baseUrl}/api/admin/notifications`, { headers: { Cookie: mgr } })).status, 200)
      assert.equal((await fetch(`${baseUrl}/api/admin/notifications/settings`, { method: 'PATCH', headers: { Cookie: mgr, 'X-Requested-With': 'PremAdmin', 'Content-Type': 'application/json' }, body: '{}' })).status, 403)

      // Owner enables verified public WhatsApp number -> public catalog exposes wa.me link
      const save = await fetch(`${baseUrl}/api/admin/notifications/settings`, {
        method: 'PATCH',
        headers: { Cookie: owner, 'X-Requested-With': 'PremAdmin', 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsappEnquiryEnabled: true, whatsappEnquiryNumber: '+91 98765 43210' }),
      })
      assert.equal(save.status, 200)
      const pub = await (await fetch(`${baseUrl}/api/public/catalog`)).json()
      assert.equal(pub.settings.whatsappEnquiry.enabled, true)
      assert.equal(pub.settings.whatsappEnquiry.url, 'https://wa.me/919876543210')
    })
  })
})
