/**
 * Real HTTP client for the Prem Lehanga Studio Appointment API (`/api/*`).
 * Never fakes success responses or swallows network/server errors.
 */

export function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `pls-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

async function parseJsonSafe(response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export async function fetchAvailability(date = '', signal) {
  const query = date ? `?date=${encodeURIComponent(date)}` : ''
  const response = await fetch(`/api/availability${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  const data = await parseJsonSafe(response)
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || 'Unable to load availability right now.')
  }
  return data.availability
}

export async function submitAppointmentRequest(payload, idempotencyKey) {
  const response = await fetch('/api/appointments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonSafe(response)
  if (!response.ok || !data?.ok) {
    const err = new Error(data?.error || 'Unable to submit your appointment request right now.')
    err.status = response.status
    err.fields = data?.fields || null
    err.code = data?.code || null
    err.updatedAvailability = data?.updatedAvailability || null
    throw err
  }
  return data
}

export async function lookupAppointmentRequest(credentials) {
  const response = await fetch('/api/appointments/lookup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(credentials),
  })
  const data = await parseJsonSafe(response)
  if (!response.ok || !data?.ok) {
    const err = new Error(data?.error || 'Unable to locate an appointment request with those details.')
    err.status = response.status
    throw err
  }
  return data
}

export async function cancelAppointmentRequest(payload) {
  const response = await fetch('/api/appointments/cancel', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonSafe(response)
  if (!response.ok || !data?.ok) {
    const err = new Error(data?.error || 'Unable to cancel this appointment request.')
    err.status = response.status
    throw err
  }
  return data
}

export async function rescheduleAppointmentRequest(payload) {
  const response = await fetch('/api/appointments/reschedule', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonSafe(response)
  if (!response.ok || !data?.ok) {
    const err = new Error(data?.error || 'Unable to reschedule this appointment request.')
    err.status = response.status
    err.fields = data?.fields || null
    throw err
  }
  return data
}
