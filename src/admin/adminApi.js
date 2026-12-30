const CSRF_HEADER = { 'X-Requested-With': 'PremAdmin' }

export class AdminApiError extends Error {
  constructor(message, status, payload) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.payload = payload
  }
}

export async function adminFetch(path, { method = 'GET', body, signal } = {}) {
  const headers = { ...CSRF_HEADER }
  const opts = {
    method,
    credentials: 'include',
    headers,
    cache: 'no-store',
    signal,
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(body)
  }

  const res = await fetch(path, opts)
  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
  if (!res.ok || data?.ok === false) {
    throw new AdminApiError(
      data?.error || `Request failed (${res.status}).`,
      res.status,
      data,
    )
  }
  return data
}

export async function downloadAdminCsv(path, filename) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { ...CSRF_HEADER },
    cache: 'no-store',
  })
  if (!res.ok) {
    let msg = `Export failed (${res.status}).`
    try {
      const errData = await res.json()
      if (errData?.error) msg = errData.error
    } catch { /* ignore */ }
    throw new AdminApiError(msg, res.status)
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
