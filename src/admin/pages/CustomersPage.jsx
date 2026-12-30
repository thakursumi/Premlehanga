import { useEffect, useState } from 'react'
import { adminFetch } from '../adminApi'
import { Drawer, EmptyState, StatusBadge } from '../components/AdminPrimitives'

function maskPhone(phone) {
  const s = String(phone || '')
  if (s.length <= 4) return s
  return `${'•'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  async function load(q = query) {
    try {
      const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''
      const res = await adminFetch(`/api/admin/customers${qs}`)
      setCustomers(res.customers || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load('') }, [])

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Customers</h1>
          <p>Grouped deterministically by normalized phone number — never merged by name alone. Phone numbers remain masked in the list view.</p>
        </div>
      </div>

      <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
        <form className="adm-toolbar" onSubmit={(e) => { e.preventDefault(); load(query) }}>
          <input className="adm-input" placeholder="Search name, phone, or email" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="submit" className="adm-btn adm-btn--primary">Search</button>
        </form>
        {error && <div className="adm-alert adm-alert--error">{error}</div>}
        {customers.length === 0 ? (
          <EmptyState title="No customer profiles yet" description="Profiles appear automatically once appointment requests are recorded." />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Name</th><th>Phone</th><th>Requests</th><th>Latest Date</th><th>Collections</th><th /></tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.phoneNormalized}>
                    <td><strong>{c.customerName}</strong></td>
                    <td>{maskPhone(c.phoneNormalized)}</td>
                    <td>{c.appointmentCount}</td>
                    <td>{c.latestDate}</td>
                    <td>{c.collections?.length ? c.collections.join(', ') : '—'}</td>
                    <td>
                      <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => setSelected(c)}>
                        History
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
        <Drawer title={selected.customerName} subtitle={`${selected.phoneNormalized}${selected.email ? ` · ${selected.email}` : ''}`} onClose={() => setSelected(null)}>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Ref</th><th>Date</th><th>Occasion</th><th>Status</th></tr>
              </thead>
              <tbody>
                {selected.appointments.map((a) => (
                  <tr key={a.bookingReference}>
                    <td><strong>{a.bookingReference}</strong></td>
                    <td>{a.preferredDate}</td>
                    <td>{a.occasion}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Drawer>
      )}
    </>
  )
}
