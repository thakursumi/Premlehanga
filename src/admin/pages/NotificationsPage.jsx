import { useEffect, useState } from 'react'
import { Ban, Play, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'
import { Drawer, EmptyState, KpiCard, StatusBadge } from '../components/AdminPrimitives'

const STATUS_FILTERS = ['Pending', 'Scheduled', 'Processing', 'Accepted by Provider', 'Delivered', 'Failed', 'Cancelled', 'Skipped']

function statusTone(status) {
  const s = String(status || '').toLowerCase()
  if (s === 'operational' || s === 'configured' || s === 'delivered' || s === 'accepted by provider') return 'adm-badge--active'
  if (s === 'verification required' || s === 'incomplete' || s === 'pending' || s === 'scheduled') return 'adm-badge--pending'
  return 'adm-badge--cancelled'
}

export default function NotificationsPage() {
  const { can, notify } = useAdmin()
  const [tab, setTab] = useState('queue') // 'queue' | 'providers' | 'templates' | 'settings'
  const [rows, setRows] = useState([])
  const [counts, setCounts] = useState({})
  const [statusData, setStatusData] = useState(null)
  const [settingsForm, setSettingsForm] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [channelFilter, setChannelFilter] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [checkingLive, setCheckingLive] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function loadQueue(st = statusFilter, ch = channelFilter, q = query) {
    try {
      const p = new URLSearchParams()
      if (st) p.set('status', st)
      if (ch) p.set('channel', ch)
      if (q.trim()) p.set('q', q.trim())
      const res = await adminFetch(`/api/admin/notifications?${p.toString()}`)
      setRows(res.notifications || [])
      setCounts(res.counts || {})
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function loadStatus(live = false) {
    if (live) setCheckingLive(true)
    try {
      const res = await adminFetch(`/api/admin/notifications/status${live ? '?live=true' : ''}`)
      setStatusData(res)
      if (!settingsForm && res.settings) setSettingsForm(res.settings)
      if (live) notify('Live provider verification completed.')
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      if (live) setCheckingLive(false)
    }
  }

  useEffect(() => {
    loadQueue(statusFilter, channelFilter, query)
  }, [statusFilter, channelFilter])

  useEffect(() => {
    loadStatus(false)
  }, [])

  async function handleRetry(id) {
    try {
      await adminFetch(`/api/admin/notifications/${id}/retry`, { method: 'POST' })
      notify('Notification queued for retry.')
      setSelected(null)
      loadQueue()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  async function handleCancel(id) {
    try {
      await adminFetch(`/api/admin/notifications/${id}/cancel`, { method: 'POST' })
      notify('Unsent notification cancelled.')
      setSelected(null)
      loadQueue()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  async function handleProcessQueue() {
    setProcessing(true)
    try {
      const res = await adminFetch('/api/admin/notifications/process', { method: 'POST' })
      const s = res.summary
      notify(`Worker run: ${s.claimed} claimed · ${s.accepted} accepted · ${s.deferredMissingCreds} awaiting creds · ${s.failed} failed.`)
      loadQueue()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setProcessing(false)
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault()
    if (!settingsForm) return
    setSaving(true)
    try {
      const res = await adminFetch('/api/admin/notifications/settings', {
        method: 'PATCH',
        body: {
          ...settingsForm,
          reminderHoursBefore: Number(settingsForm.reminderHoursBefore) || 24,
          maxRetries: Number(settingsForm.maxRetries) || 4,
          retentionDays: Number(settingsForm.retentionDays) || 180,
        },
      })
      setSettingsForm(res.settings)
      notify('Notification & reminder settings saved.')
      loadStatus(false)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const totalCount = Object.values(counts).reduce((a, b) => a + b, 0)
  const providers = statusData?.providers

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Notifications</h1>
          <p>Transactional outbox, reminder schedule, verified provider checks, and delivery recovery. No fake delivery statuses or exposed API secrets.</p>
        </div>
        <div className="adm-page-head__actions">
          {can('notifications:settings') && (
            <button type="button" className="adm-btn adm-btn--primary" disabled={processing} onClick={handleProcessQueue}>
              <Play size={14} /> {processing ? 'Processing…' : 'Run queue worker'}
            </button>
          )}
          <button type="button" className="adm-btn adm-btn--secondary" onClick={() => { loadQueue(); loadStatus(false) }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <div className="adm-kpi-grid">
        <KpiCard label="Total Outbox" value={totalCount} note="Recorded communication events" />
        <KpiCard label="Pending / Scheduled" value={(counts.Pending || 0) + (counts.Scheduled || 0)} note="Awaiting send window or creds" />
        <KpiCard label="Accepted / Delivered" value={(counts['Accepted by Provider'] || 0) + (counts.Delivered || 0)} note={`${counts.Delivered || 0} webhook-confirmed delivered`} />
        <KpiCard label="Failed / Skipped" value={(counts.Failed || 0) + (counts.Skipped || 0)} note={`${counts.Failed || 0} failed · ${counts.Skipped || 0} skipped`} />
      </div>

      <div className="adm-toolbar" role="tablist" aria-label="Notification center views">
        {[
          { id: 'queue', label: 'Delivery Queue' },
          { id: 'providers', label: 'Provider Status' },
          { id: 'templates', label: 'Templates (08)' },
          { id: 'settings', label: 'Reminder & Channel Rules' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`adm-btn adm-btn--sm ${tab === t.id ? 'adm-btn--primary' : 'adm-btn--secondary'}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="adm-alert adm-alert--error">{error}</div>}

      {tab === 'queue' && (
        <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
          <form className="adm-toolbar" onSubmit={(e) => { e.preventDefault(); loadQueue(statusFilter, channelFilter, query) }}>
            <input className="adm-input" placeholder="Search booking ref, event, msg ID" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s} ({counts[s] || 0})</option>)}
            </select>
            <select className="adm-select" value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)}>
              <option value="">All channels</option>
              <option value="email">Email (Resend)</option>
              <option value="whatsapp">WhatsApp (Cloud API)</option>
            </select>
            <button type="submit" className="adm-btn adm-btn--primary">Apply</button>
          </form>

          {rows.length === 0 ? (
            <EmptyState title="No notifications in queue" description="Appointment submissions, confirmations, reschedules, cancellations, and logged enquiries create persistent outbox entries automatically." />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr><th>Event</th><th>Channel</th><th>Ref</th><th>Recipient</th><th>Status</th><th>Attempts</th><th>Scheduled</th><th /></tr>
                </thead>
                <tbody>
                  {rows.map((n) => (
                    <tr key={n.id}>
                      <td><strong>{n.eventType}</strong><div style={{ fontSize: 11, color: 'var(--palette-muted)' }}>{n.recipientRole}</div></td>
                      <td>{n.channel}</td>
                      <td>{n.bookingReference || n.enquiryId?.slice(0, 8) || '—'}</td>
                      <td>{n.recipientMasked || '—'}</td>
                      <td><span className={`adm-badge ${statusTone(n.status)}`}>{n.status}</span></td>
                      <td>{n.attemptCount}/{n.maxAttempts}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{new Date(n.scheduledFor).toLocaleString()}</td>
                      <td>
                        <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => setSelected(n)}>Inspect</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'providers' && (
        <section className="adm-card" style={{ display: 'grid', gap: 16 }}>
          <div className="adm-card__head" style={{ marginBottom: 0 }}>
            <h2 className="adm-card__title">Integration & Verification Status</h2>
            <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" disabled={checkingLive} onClick={() => loadStatus(true)}>
              <ShieldCheck size={14} /> {checkingLive ? 'Verifying…' : 'Verify live status'}
            </button>
          </div>
          {!providers ? <p>Loading provider status…</p> : (
            <div className="adm-form-grid">
              {[
                { key: 'Email (Resend)', ...providers.email },
                { key: 'WhatsApp Business Cloud API', ...providers.whatsapp },
                { key: 'Scheduled Worker (CRON_SECRET)', ...providers.worker },
                { key: 'Reminder Policy', ...providers.reminders },
              ].map((p) => (
                <div key={p.key} className="adm-card" style={{ padding: 16, display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong>{p.key}</strong>
                    <span className={`adm-badge ${statusTone(p.status)}`}>{p.status}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--palette-muted)' }}>{p.detail}</p>
                  {'senderVerification' in p && (
                    <div style={{ fontSize: 12 }}>Sender verification: <strong>{p.senderVerification}</strong></div>
                  )}
                  {'webhookConfigured' in p && (
                    <div style={{ fontSize: 12 }}>Webhook signing secret: <strong>{p.webhookConfigured ? 'Configured' : 'Not set'}</strong></div>
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="adm-alert adm-alert--info">
            Environment keys alone never display as Operational. Click <strong>Verify live status</strong> to run an authenticated check against Resend or Meta Graph API once credentials are configured.
          </div>
        </section>
      )}

      {tab === 'templates' && (
        <section className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Template ID</th><th>Audience</th><th>Email Design</th><th>WhatsApp Env Var</th><th>WA Status</th></tr>
              </thead>
              <tbody>
                {(statusData?.templates || []).map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.label}</strong><div style={{ fontSize: 11, color: 'var(--palette-muted)' }}>{t.id}</div></td>
                    <td>{t.audience}</td>
                    <td><span className="adm-badge adm-badge--active">HTML + Text</span></td>
                    <td><code>{t.whatsappEnvVar}</code></td>
                    <td>
                      <span className={`adm-badge ${t.whatsappTemplateConfigured ? 'adm-badge--active' : 'adm-badge--pending'}`}>
                        {t.whatsappTemplateConfigured ? 'Set (approval req.)' : 'Unset (Skipped)'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'settings' && settingsForm && (
        <form className="adm-card adm-form-grid" style={{ maxWidth: 820 }} onSubmit={handleSaveSettings}>
          <label className="adm-checkbox adm-form-grid__full">
            <input type="checkbox" disabled={!can('notifications:settings')} checked={Boolean(settingsForm.remindersEnabled)} onChange={(e) => setSettingsForm({ ...settingsForm, remindersEnabled: e.target.checked })} />
            <span>Enable automated reminder scheduling</span>
          </label>
          <label className="adm-checkbox adm-form-grid__full">
            <input type="checkbox" disabled={!can('notifications:settings')} checked={Boolean(settingsForm.reminderRequireConfirmed)} onChange={(e) => setSettingsForm({ ...settingsForm, reminderRequireConfirmed: e.target.checked })} />
            <span>Send reminders only for Confirmed appointments (recommended)</span>
          </label>
          <label className="adm-field">
            <span>Reminder Lead Time (hours before)</span>
            <input className="adm-input" type="number" min="1" max="168" disabled={!can('notifications:settings')} value={settingsForm.reminderHoursBefore} onChange={(e) => setSettingsForm({ ...settingsForm, reminderHoursBefore: e.target.value })} />
          </label>
          <label className="adm-field">
            <span>Max Retries (bounded backoff)</span>
            <input className="adm-input" type="number" min="1" max="8" disabled={!can('notifications:settings')} value={settingsForm.maxRetries} onChange={(e) => setSettingsForm({ ...settingsForm, maxRetries: e.target.value })} />
          </label>
          <label className="adm-field">
            <span>Verified Studio Alert Email <small>(optional)</small></span>
            <input className="adm-input" type="email" disabled={!can('notifications:settings')} value={settingsForm.studioNotifyEmail} onChange={(e) => setSettingsForm({ ...settingsForm, studioNotifyEmail: e.target.value })} />
          </label>
          <label className="adm-field">
            <span>Verified Studio Alert WhatsApp <small>(optional)</small></span>
            <input className="adm-input" disabled={!can('notifications:settings')} value={settingsForm.studioNotifyWhatsApp} onChange={(e) => setSettingsForm({ ...settingsForm, studioNotifyWhatsApp: e.target.value })} placeholder="Include country code" />
          </label>
          <label className="adm-field">
            <span>Public WhatsApp Business Number <small>(click-to-chat)</small></span>
            <input className="adm-input" disabled={!can('notifications:settings')} value={settingsForm.whatsappEnquiryNumber} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappEnquiryNumber: e.target.value })} placeholder="Leave blank until verified" />
          </label>
          <label className="adm-checkbox" style={{ alignSelf: 'end', paddingBottom: 10 }}>
            <input type="checkbox" disabled={!can('notifications:settings')} checked={Boolean(settingsForm.whatsappEnquiryEnabled)} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappEnquiryEnabled: e.target.checked })} />
            <span>Show WhatsApp enquiry button on storefront</span>
          </label>
          <label className="adm-checkbox">
            <input type="checkbox" disabled={!can('notifications:settings')} checked={Boolean(settingsForm.emailEnabled)} onChange={(e) => setSettingsForm({ ...settingsForm, emailEnabled: e.target.checked })} />
            <span>Email channel enabled</span>
          </label>
          <label className="adm-checkbox">
            <input type="checkbox" disabled={!can('notifications:settings')} checked={Boolean(settingsForm.whatsappEnabled)} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappEnabled: e.target.checked })} />
            <span>WhatsApp channel enabled</span>
          </label>
          {can('notifications:settings') && (
            <div className="adm-form-grid__full">
              <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save rules'}</button>
            </div>
          )}
        </form>
      )}

      {selected && (
        <Drawer title={selected.eventType} subtitle={`${selected.channel} · ${selected.recipientRole}`} onClose={() => setSelected(null)}>
          <span className={`adm-badge ${statusTone(selected.status)}`} style={{ justifySelf: 'start' }}>{selected.status}</span>
          <dl className="adm-meta-list">
            <div><dt>Provider</dt><dd>{selected.provider}</dd></div>
            <div><dt>Template</dt><dd>{selected.templateId}</dd></div>
            <div><dt>Recipient</dt><dd>{selected.recipientMasked || '—'}</dd></div>
            <div><dt>Attempts</dt><dd>{selected.attemptCount}/{selected.maxAttempts}</dd></div>
            <div><dt>Provider Msg ID</dt><dd>{selected.providerMessageId || '—'}</dd></div>
            <div><dt>Delivered At</dt><dd>{selected.deliveredAt ? new Date(selected.deliveredAt).toLocaleString() : 'Not confirmed'}</dd></div>
            {selected.failureCategory && <div><dt>Failure Category</dt><dd><code>{selected.failureCategory}</code></dd></div>}
            {selected.nextRetryAt && <div><dt>Next Retry</dt><dd>{new Date(selected.nextRetryAt).toLocaleString()}</dd></div>}
          </dl>
          {selected.failureMessage && <div className="adm-alert adm-alert--error">{selected.failureMessage}</div>}
          {can('notifications:write') && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['Failed', 'Pending'].includes(selected.status) && (
                <button type="button" className="adm-btn adm-btn--primary adm-btn--sm" onClick={() => handleRetry(selected.id)}>
                  <RotateCcw size={14} /> Retry delivery
                </button>
              )}
              {['Pending', 'Scheduled', 'Failed'].includes(selected.status) && (
                <button type="button" className="adm-btn adm-btn--danger adm-btn--sm" onClick={() => handleCancel(selected.id)}>
                  <Ban size={14} /> Cancel unsent
                </button>
              )}
            </div>
          )}
        </Drawer>
      )}
    </>
  )
}
