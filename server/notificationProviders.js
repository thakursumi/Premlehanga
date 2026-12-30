import {
  buildWhatsAppBodyParameters,
  renderEmailTemplate,
  resolveWhatsAppTemplateConfig,
} from './notificationTemplates.js'

const DEFAULT_TIMEOUT_MS = 10_000
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function redactSecrets(text, env = process.env) {
  let clean = String(text || '')
  for (const key of ['RESEND_API_KEY', 'RESEND_WEBHOOK_SECRET', 'WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_APP_SECRET', 'WHATSAPP_WEBHOOK_VERIFY_TOKEN', 'CRON_SECRET', 'APPOINTMENT_ADMIN_TOKEN']) {
    const secret = env[key]
    if (secret && secret.length >= 6) {
      clean = clean.split(secret).join('[REDACTED]')
    }
  }
  return clean.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]').slice(0, 300)
}

function normalizeWhatsAppDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return null
  return digits
}

async function fetchWithTimeout(fetchImpl, url, options, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export function classifyResendError(status, message) {
  const msg = String(message || '')
  if (status === 401 || /invalid.*api.*key/i.test(msg)) {
    return { category: 'invalid_credentials', retryable: false, message: 'Email provider rejected credentials.' }
  }
  if (status === 403 || /domain.*not.*verified|verify.*domain/i.test(msg)) {
    return { category: 'unverified_sender', retryable: false, message: 'Sending domain or email identity is not verified in Resend.' }
  }
  if (status === 422 || /invalid.*email|validation/i.test(msg)) {
    return { category: 'invalid_recipient', retryable: false, message: 'Recipient email address or payload was rejected.' }
  }
  if (status === 429) {
    return { category: 'rate_limited', retryable: true, message: 'Email provider rate limit reached.' }
  }
  if (status >= 500) {
    return { category: 'provider_outage', retryable: true, message: 'Email provider temporarily unavailable.' }
  }
  return { category: 'permanent_rejection', retryable: false, message: msg || `HTTP ${status}` }
}

export function classifyWhatsAppError(status, errObj = {}) {
  const code = Number(errObj?.code || 0)
  const msg = String(errObj?.message || '')
  if (status === 401 || code === 190) {
    return { category: 'invalid_credentials', retryable: false, message: 'WhatsApp access token is invalid or expired.' }
  }
  if (code === 132001 || code === 132000 || /template/i.test(msg)) {
    return { category: 'unapproved_template', retryable: false, message: 'WhatsApp template is missing, unapproved, or parameter count mismatched.' }
  }
  if (code === 131030 || code === 131026 || code === 100) {
    return { category: 'invalid_recipient', retryable: false, message: 'Recipient phone number is not valid or not registered on WhatsApp.' }
  }
  if (status === 429 || code === 4 || code === 80007 || code === 130429) {
    return { category: 'rate_limited', retryable: true, message: 'WhatsApp API rate limit reached.' }
  }
  if (status >= 500) {
    return { category: 'provider_outage', retryable: true, message: 'Meta WhatsApp API temporarily unavailable.' }
  }
  return { category: 'permanent_rejection', retryable: false, message: msg || `HTTP ${status}` }
}

export function isResendConfigured(env = process.env) {
  const hasKey = Boolean(env.RESEND_API_KEY && env.RESEND_API_KEY.trim())
  const hasFrom = Boolean(env.RESEND_FROM_EMAIL && env.RESEND_FROM_EMAIL.trim())
  return { configured: hasKey && hasFrom, hasKey, hasFrom }
}

export function isWhatsAppConfigured(env = process.env) {
  const hasToken = Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_ACCESS_TOKEN.trim())
  const hasPhoneId = Boolean(env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_PHONE_NUMBER_ID.trim())
  const hasWaba = Boolean(env.WHATSAPP_BUSINESS_ACCOUNT_ID && env.WHATSAPP_BUSINESS_ACCOUNT_ID.trim())
  return { configured: hasToken && hasPhoneId, hasToken, hasPhoneId, hasWaba }
}

export async function sendResendEmail(job, data, studio, { env = process.env, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const cfg = isResendConfigured(env)
  if (!cfg.configured) {
    return { ok: false, provider: 'resend', category: 'missing_credentials', retryable: false, message: 'Resend API key or verified sender email is not configured.' }
  }
  const to = String(job.recipient_address || '').trim().toLowerCase()
  if (!EMAIL_RE.test(to)) {
    return { ok: false, provider: 'resend', category: 'invalid_recipient', retryable: false, message: 'Invalid recipient email format.' }
  }

  const rendered = renderEmailTemplate(job.event_type, data, studio)
  try {
    const res = await fetchWithTimeout(
      fetchImpl,
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': job.id,
        },
        body: JSON.stringify({
          from: env.RESEND_FROM_EMAIL.trim(),
          to: [to],
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
        }),
      },
      timeoutMs,
    )
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      const classified = classifyResendError(res.status, body?.message || body?.error)
      return {
        ok: false,
        provider: 'resend',
        category: classified.category,
        retryable: classified.retryable,
        message: redactSecrets(classified.message, env),
      }
    }
    if (!body?.id) {
      return { ok: false, provider: 'resend', category: 'provider_outage', retryable: true, message: 'Provider accepted request without message ID.' }
    }
    return { ok: true, provider: 'resend', providerMessageId: String(body.id) }
  } catch (err) {
    const isTimeout = err?.name === 'AbortError'
    return {
      ok: false,
      provider: 'resend',
      category: isTimeout ? 'timeout' : 'network_error',
      retryable: true,
      message: redactSecrets(isTimeout ? 'Email provider request timed out.' : (err?.message || 'Network error'), env),
    }
  }
}

export async function sendWhatsAppTemplate(job, data, { env = process.env, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const cfg = isWhatsAppConfigured(env)
  if (!cfg.configured) {
    return { ok: false, provider: 'whatsapp_cloud', category: 'missing_credentials', retryable: false, message: 'WhatsApp Phone Number ID or Access Token is not configured.' }
  }
  const tmpl = resolveWhatsAppTemplateConfig(job.event_type, env)
  if (!tmpl) {
    return { ok: false, provider: 'whatsapp_cloud', category: 'unapproved_template', retryable: false, message: `Meta-approved template name not configured for ${job.event_type}.` }
  }
  const toDigits = normalizeWhatsAppDigits(job.recipient_address)
  if (!toDigits) {
    return { ok: false, provider: 'whatsapp_cloud', category: 'invalid_recipient', retryable: false, message: 'Recipient phone number cannot be normalized to E.164 digits.' }
  }

  const version = String(env.WHATSAPP_GRAPH_API_VERSION || 'v21.0').trim() || 'v21.0'
  const url = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(env.WHATSAPP_PHONE_NUMBER_ID.trim())}/messages`
  const params = buildWhatsAppBodyParameters(job.event_type, data).map((text) => ({
    type: 'text',
    text: String(text ?? '').slice(0, 120) || '-',
  }))

  try {
    const res = await fetchWithTimeout(
      fetchImpl,
      url,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toDigits,
          type: 'template',
          template: {
            name: tmpl.templateName,
            language: { code: tmpl.languageCode },
            components: [{ type: 'body', parameters: params }],
          },
        }),
      },
      timeoutMs,
    )
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      const classified = classifyWhatsAppError(res.status, body?.error)
      return {
        ok: false,
        provider: 'whatsapp_cloud',
        category: classified.category,
        retryable: classified.retryable,
        message: redactSecrets(classified.message, env),
      }
    }
    const msgId = body?.messages?.[0]?.id
    if (!msgId) {
      return { ok: false, provider: 'whatsapp_cloud', category: 'provider_outage', retryable: true, message: 'WhatsApp API response omitted message ID.' }
    }
    return { ok: true, provider: 'whatsapp_cloud', providerMessageId: String(msgId), templateName: tmpl.templateName }
  } catch (err) {
    const isTimeout = err?.name === 'AbortError'
    return {
      ok: false,
      provider: 'whatsapp_cloud',
      category: isTimeout ? 'timeout' : 'network_error',
      retryable: true,
      message: redactSecrets(isTimeout ? 'WhatsApp API request timed out.' : (err?.message || 'Network error'), env),
    }
  }
}

export async function probeEmailProvider({ env = process.env, fetchImpl = fetch } = {}) {
  const cfg = isResendConfigured(env)
  if (!cfg.hasKey && !cfg.hasFrom) {
    return { status: 'Disconnected', senderVerification: 'Disconnected', detail: 'RESEND_API_KEY and RESEND_FROM_EMAIL are not set.' }
  }
  if (!cfg.configured) {
    return { status: 'Incomplete', senderVerification: 'Incomplete', detail: 'Both RESEND_API_KEY and RESEND_FROM_EMAIL are required.' }
  }
  try {
    const res = await fetchWithTimeout(fetchImpl, 'https://api.resend.com/domains', {
      method: 'GET',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY.trim()}` },
    }, 8000)
    if (res.status === 401 || res.status === 403) {
      return { status: 'Error', senderVerification: 'Error', detail: 'Resend rejected the configured API key.' }
    }
    if (!res.ok) {
      return { status: 'Error', senderVerification: 'Verification Required', detail: `Resend verification check returned HTTP ${res.status}.` }
    }
    const data = await res.json().catch(() => ({}))
    const domains = Array.isArray(data?.data) ? data.data : []
    const fromDomain = env.RESEND_FROM_EMAIL.split('@')[1]?.replace(/[>\s]/g, '').toLowerCase()
    const match = domains.find((d) => String(d.name || '').toLowerCase() === fromDomain)
    if (match && match.status === 'verified') {
      return { status: 'Operational', senderVerification: 'Operational', detail: `Verified sending domain (${match.name}).` }
    }
    return {
      status: 'Verification Required',
      senderVerification: 'Verification Required',
      detail: fromDomain ? `Domain ${fromDomain} is not confirmed verified in Resend.` : 'Check RESEND_FROM_EMAIL sender domain.',
    }
  } catch {
    return { status: 'Error', senderVerification: 'Verification Required', detail: 'Could not reach Resend API to verify credentials.' }
  }
}

export async function probeWhatsAppProvider({ env = process.env, fetchImpl = fetch } = {}) {
  const cfg = isWhatsAppConfigured(env)
  if (!cfg.hasToken && !cfg.hasPhoneId) {
    return { status: 'Disconnected', senderVerification: 'Disconnected', detail: 'Meta WhatsApp Cloud API credentials are not configured.' }
  }
  if (!cfg.configured) {
    return { status: 'Incomplete', senderVerification: 'Incomplete', detail: 'Both WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID are required.' }
  }
  const version = String(env.WHATSAPP_GRAPH_API_VERSION || 'v21.0').trim() || 'v21.0'
  try {
    const res = await fetchWithTimeout(
      fetchImpl,
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(env.WHATSAPP_PHONE_NUMBER_ID.trim())}?fields=verified_name,display_phone_number`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN.trim()}` },
      },
      8000,
    )
    if (res.status === 401 || res.status === 403) {
      return { status: 'Error', senderVerification: 'Error', detail: 'Meta rejected WHATSAPP_ACCESS_TOKEN.' }
    }
    if (!res.ok) {
      return { status: 'Error', senderVerification: 'Verification Required', detail: `Meta verification check returned HTTP ${res.status}.` }
    }
    const info = await res.json().catch(() => ({}))
    return {
      status: 'Operational',
      senderVerification: info?.verified_name ? 'Operational' : 'Verification Required',
      detail: info?.display_phone_number ? `Verified line reachable (${info.display_phone_number}).` : 'Phone number ID reachable.',
    }
  } catch {
    return { status: 'Error', senderVerification: 'Verification Required', detail: 'Could not reach Meta Graph API to verify credentials.' }
  }
}
