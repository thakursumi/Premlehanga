import { useEffect, useState } from 'react'
import { adminFetch } from '../adminApi'
import { EmptyState, StatusBadge } from '../components/AdminPrimitives'

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([])
  const [actionFilter, setActionFilter] = useState('')
  const [error, setError] = useState('')

  async function load(action = actionFilter) {
    try {
      const qs = action.trim() ? `?action=${encodeURIComponent(action.trim())}&limit=150` : '?limit=150'
      const res = await adminFetch(`/api/admin/audit-logs${qs}`)
      setLogs(res.logs || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load('') }, [])

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Audit Logs</h1>
          <p>Append-only administrative event history. Sensitive secrets, passwords, and session tokens are never logged.</p>
        </div>
      </div>
      <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
        <form className="adm-toolbar" onSubmit={(e) => { e.preventDefault(); load(actionFilter) }}>
          <input className="adm-input" placeholder="Filter by action (e.g. product, auth)" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} />
          <button type="submit" className="adm-btn adm-btn--primary">Filter</button>
        </form>
        {error && <div className="adm-alert adm-alert--error">{error}</div>}
        {logs.length === 0 ? (
          <EmptyState title="No audit events matched" description="Try clearing the filter." />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Resource</th><th>Summary</th><th>Outcome</th></tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{new Date(l.created_at).toLocaleString()}</td>
                    <td>{l.actor_email || 'system'}<div style={{ fontSize: 11, color: 'var(--palette-muted)' }}>{l.actor_role || ''}</div></td>
                    <td><code>{l.action}</code></td>
                    <td>{l.resource_type}{l.resource_id ? `: ${l.resource_id}` : ''}</td>
                    <td>{l.summary || '—'}</td>
                    <td><StatusBadge status={l.outcome} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
