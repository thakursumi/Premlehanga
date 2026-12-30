import crypto from 'node:crypto'
import { safeEqualString } from './security.js'

const SVIX_MAX_AGE_SECONDS = 300 // 5-minute replay tolerance

/**
 * Meta WhatsApp Cloud API GET verification challenge handler.
 */
export function verifyWhatsAppChallenge(searchParams, verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
  if (!verifyToken || verifyToken.trim().length < 8) {
    return { ok: false, status: 503, error: 'WhatsApp webhook verify token is not configured.' }
  }
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token') || ''
  const challenge = searchParams.get('hub.challenge') || ''
  if (mode === 'subscribe' && safeEqualString(token, verifyToken.trim())) {
    return { ok: true, status: 200, challenge }
  }
  return { ok: false, status: 403, error: 'Webhook verification failed.' }
}

/**
 * Meta WhatsApp Cloud API POST signature check using X-Hub-Signature-256 over raw bytes.
 */
export function verifyWhatsAppSignature(rawBuffer, signatureHeader, appSecret = process.env.WHATSAPP_APP_SECRET) {
  if (!appSecret || !appSecret.trim()) {
    return { ok: false, status: 503, error: 'WHATSAPP_APP_SECRET is not configured.' }
  }
  if (!signatureHeader || typeof signatureHeader !== 'string' || !signatureHeader.startsWith('sha256=')) {
    return { ok: false, status: 401, error: 'Missing or malformed X-Hub-Signature-256 header.' }
  }
  const providedHex = signatureHeader.slice(7).trim().toLowerCase()
  if (!/^[a-f0-9]{64}$/.test(providedHex)) {
    return { ok: false, status: 401, error: 'Invalid signature format.' }
  }
  const expectedHex = crypto
    .createHmac('sha256', appSecret.trim())
    .update(rawBuffer)
    .digest('hex')
  const ok = crypto.timingSafeEqual(Buffer.from(providedHex, 'hex'), Buffer.from(expectedHex, 'hex'))
  return ok ? { ok: true } : { ok: false, status: 403, error: 'Invalid WhatsApp webhook signature.' }
}

/**
 * Resend / Svix POST webhook signature check (svix-id, svix-timestamp, svix-signature).
 * Uses raw body bytes and rejects timestamps outside the 5-minute replay window.
 */
export function verifyResendWebhookSignature(
  rawBuffer,
  headers,
  webhookSecret = process.env.RESEND_WEBHOOK_SECRET,
  nowUnixSec = Math.floor(Date.now() / 1000),
) {
  if (!webhookSecret || !webhookSecret.trim()) {
    return { ok: false, status: 503, error: 'RESEND_WEBHOOK_SECRET is not configured.' }
  }
  const svixId = headers['svix-id'] || ''
  const svixTimestamp = headers['svix-timestamp'] || ''
  const svixSignature = headers['svix-signature'] || ''
  if (!svixId || !svixTimestamp || !svixSignature) {
    return { ok: false, status: 401, error: 'Missing required Svix webhook headers.' }
  }

  const tsNum = Number(svixTimestamp)
  if (!Number.isFinite(tsNum) || Math.abs(nowUnixSec - tsNum) > SVIX_MAX_AGE_SECONDS) {
    return { ok: false, status: 401, error: 'Webhook timestamp outside replay tolerance window.' }
  }

  const rawSecret = webhookSecret.trim().replace(/^whsec_/, '')
  let keyBytes
  try {
    keyBytes = Buffer.from(rawSecret, 'base64')
  } catch {
    return { ok: false, status: 500, error: 'Malformed webhook signing secret.' }
  }

  const signedContent = `${svixId}.${svixTimestamp}.${rawBuffer.toString('utf8')}`
  const expectedB64 = crypto.createHmac('sha256', keyBytes).update(signedContent, 'utf8').digest('base64')

  const candidates = String(svixSignature)
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.startsWith('v1,'))
    .map((part) => part.slice(3))

  const expectedBuf = Buffer.from(expectedB64, 'utf8')
  const matched = candidates.some((sig) => {
    const sigBuf = Buffer.from(sig, 'utf8')
    return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)
  })

  return matched ? { ok: true, svixId, svixTimestamp } : { ok: false, status: 403, error: 'Invalid Resend webhook signature.' }
}

/**
 * Prevents out-of-order webhooks from downgrading terminal or advanced states.
 */
const STATUS_RANK = {
  Pending: 0,
  Scheduled: 0,
  Skipped: 1,
  Processing: 2,
  Failed: 3,
  'Accepted by Provider': 4,
  Delivered: 6,
  Cancelled: 7,
}

export function shouldApplyWebhookStatus(currentStatus, nextStatus) {
  if (currentStatus === 'Cancelled') return false
  if (currentStatus === 'Delivered') return false
  if (nextStatus === 'Delivered') return true
  if (nextStatus === 'Failed') return currentStatus !== 'Delivered'
  return (STATUS_RANK[nextStatus] ?? 0) >= (STATUS_RANK[currentStatus] ?? 0)
}
