import { useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { adminFetch, downloadAdminCsv } from '../adminApi'
import { useAdmin } from '../AdminContext'
import { Drawer, EmptyState, StatusBadge } from '../components/AdminPrimitives'

const STATUSES = ['Pending', 'Confirmed', 'Rescheduled', 'Cancelled', 'Completed', 'No Show']
const ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Rescheduled', 'Cancelled'],
  Confirmed: ['Rescheduled', 'Cancelled', 'Completed', 'No Show'],
  Rescheduled: ['Confirmed', 'Rescheduled', 'Cancelled', 'Completed', 'No Show'],
  Cancelled: [],
  Completed: [],
  'No Show': [],
}

export default function AppointmentsPage() {
  const { can, notify } = useAdmin()
  const [rows, setRows] = useState([])
  const [counts, setCounts] = useState({})
  const [statusFilter, setStatusFilter] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [reasonDraft, setReasonDraft] = useState('')
  const [saving, setSaving] = useState(false)

  async function load(status = statusFilter, q = query) {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      if (q.trim()) params.set('q', q.trim())
      const res = await adminFetch(`/api/admin/appointments?${params.toString()}`)
      setRows(res.appointments || [])
      setCounts(res.counts || {})
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(statusFilter, query)
  }, [statusFilter])

  async function openDetail(ref) {
    try {
      const res = await adminFetch(`/api/admin/appointments/${encodeURIComponent(ref)}`)
      setSelected(res.appointment)
      setNoteDraft(res.appointment.internalNote || '')
      setReasonDraft('')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  async function updateStatus(nextStatus) {
    if (!selected) return
    setSaving(true)
    try {
      const res = await adminFetch(`/api/admin/appointments/${encodeURIComponent(selected.bookingReference)}/status`, {
        method: 'PATCH',
        body: { status: nextStatus, reason: reasonDraft.trim() || undefined },
      })
      setSelected(res.appointment)
      setReasonDraft('')
      notify(`Marked ${selected.bookingReference} as ${nextStatus}.`)
      load()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function saveNote() {
    if (!selected) return
    setSaving(true)
    try {
      const res = await adminFetch(`/api/admin/appointments/${encodeURIComponent(selected.bookingReference)}/note`, {
        method: 'PATCH',
        body: { note: noteDraft },
      })
      setSelected((cur) => ({ ...cur, internalNote: res.internalNote }))
      notify('Internal note saved.')
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleExport() {
    try {
      await downloadAdminCsv('/api/admin/exports/appointments.csv', 'prem-appointments.csv')
      notify('Exported formula-safe appointments CSV.')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const nextOptions = selected ? ALLOWED_TRANSITIONS[selected.status] || [] : []

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Appointments</h1>
          <p>Review customer viewing requests, transition statuses cleanly, keep internal notes, and inspect full notification history.</p>
        </div>
        <div className="adm-page-head__actions">
          {can('exports:appointments') && (
            <button type="button" className="adm-btn adm-btn--secondary" onClick={handleExport}>
              <Download size={14} /> Export CSV
            </button>
          )}
          <button type="button" className="adm-btn adm-btn--secondary" onClick={() => load()}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
        <form
          className="adm-toolbar"
          onSubmit={(e) => {
            e.preventDefault()
            load(statusFilter, query)
          }}
        >
          <input
            className="adm-input"
            placeholder="Search ref, name, occasion"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search appointments"
          />
          <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s} ({counts[s] ?? 0})</option>
            ))}
          </select>
          <button type="submit" className="adm-btn adm-btn--primary">Apply</button>
        </form>

        {error && <div className="adm-alert adm-alert--error" role="alert">{error}</div>}

        {loading ? (
          <p>Loading appointments…</p>
        ) : rows.length === 0 ? (
          <EmptyState title="No matching appointments" description="Customer submissions from the storefront will appear here automatically." />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Requested Date</th>
                  <th>Occasion</th>
                  <th>Collection</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.bookingReference}>
                    <td><strong>{a.bookingReference}</strong></td>
                    <td>{a.customerName}</td>
                    <td>{a.phoneNormalized}</td>
                    <td>{a.preferredDate}{a.timeSlot ? ` · ${a.timeSlot}` : ''}</td>
                    <td>{a.occasion}</td>
                    <td>{a.collectionTitle || '—'}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => openDetail(a.bookingReference)}>
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <Drawer
          title={selected.bookingReference}
          subtitle={`${selected.customerName} · ${selected.timezone}`}
          onClose={() => setSelected(null)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StatusBadge status={selected.status} />
            {selected.marketingConsent && <span className="adm-badge adm-badge--active">Opted into updates</span>}
          </div>

          <dl className="adm-meta-list">
            <div><dt>Phone</dt><dd>{selected.phoneNormalized}</dd></div>
            <div><dt>Email</dt><dd>{selected.email || '—'}</dd></div>
            <div><dt>Preferred Date</dt><dd>{selected.preferredDate}</dd></div>
            <div><dt>Time Slot</dt><dd>{selected.timeSlot || 'Preferred date only'}</dd></div>
            <div><dt>Occasion</dt><dd>{selected.occasion}</dd></div>
            <div><dt>Collection</dt><dd>{selected.collectionTitle || '—'}</dd></div>
            <div style={{ gridColumn: '1 / -1' }}>
              <dt>Shortlisted Designs</dt>
              <dd>{selected.products?.length ? selected.products.map((p) => p.title).join(', ') : 'None selected'}</dd>
            </div>
            {selected.customerNote && (
              <div style={{ gridColumn: '1 / -1' }}>
                <dt>Customer Note</dt>
                <dd>{selected.customerNote}</dd>
              </div>
            )}
            {selected.cancellationReason && (
              <div style={{ gridColumn: '1 / -1' }}>
                <dt>Cancellation Reason</dt>
                <dd>{selected.cancellationReason}</dd>
              </div>
            )}
          </dl>

          {can('appointments:write') && nextOptions.length > 0 && (
            <div className="adm-card" style={{ padding: 14, display: 'grid', gap: 10 }}>
              <strong style={{ fontSize: 13, color: 'var(--palette-burgundy)' }}>Transition Status</strong>
              <input
                className="adm-input"
                placeholder="Optional reason or note for status change"
                value={reasonDraft}
                onChange={(e) => setReasonDraft(e.target.value)}
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {nextOptions.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`adm-btn adm-btn--sm ${st === 'Cancelled' || st === 'No Show' ? 'adm-btn--danger' : 'adm-btn--primary'}`}
                    disabled={saving}
                    onClick={() => updateStatus(st)}
                  >
                    Mark {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="adm-field">
            <label htmlFor="adm-internal-note">Internal Studio Note (never shown to customers)</label>
            <textarea
              id="adm-internal-note"
              className="adm-textarea"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              disabled={!can('appointments:write')}
              placeholder="Private styling prep, fabric requests, or callback notes…"
            />
            {can('appointments:write') && (
              <div>
                <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" disabled={saving} onClick={saveNote}>
                  Save internal note
                </button>
              </div>
            )}
          </div>

          <div>
            <strong style={{ fontSize: 13, color: 'var(--palette-burgundy)' }}>Status Timeline</strong>
            <ul className="adm-timeline" style={{ marginTop: 8 }}>
              {(selected.history || []).map((h) => (
                <li key={h.id}>
                  <strong>{h.previous_status ? `${h.previous_status} → ${h.new_status}` : h.new_status}</strong>
                  {' '}by {h.actor}
                  {h.reason && <div>{h.reason}</div>}
                  <div style={{ color: 'var(--palette-muted)' }}>{new Date(h.created_at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <strong style={{ fontSize: 13, color: 'var(--palette-burgundy)' }}>Notification Queue Status</strong>
            <p style={{ fontSize: 12, color: 'var(--palette-muted)', margin: '4px 0 8px' }}>
              External WhatsApp/Email providers are not connected yet — events remain honestly logged as <code>pending_provider</code>.
            </p>
            <ul className="adm-timeline">
              {(selected.notifications || []).map((n) => (
                <li key={n.id}>
                  <strong>{n.channel}</strong> · {n.event_type} · <code>{n.status}</code>
                </li>
              ))}
            </ul>
          </div>
        </Drawer>
      )}
    </>
  )
}
