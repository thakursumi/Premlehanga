import { useEffect, useState } from 'react'
import { adminFetch } from '../adminApi'
import { BarChart, KpiCard } from '../components/AdminPrimitives'

export default function AnalyticsPage() {
  const [data, setData] = useState(null)
  const [days, setDays] = useState(30)
  const [error, setError] = useState('')

  useEffect(() => {
    adminFetch(`/api/admin/dashboard?days=${days}`)
      .then(setData)
      .catch((err) => setError(err.message))
  }, [days])

  const m = data?.metrics
  const total = m?.totalAppointments || 0
  const confirmRate = total > 0 ? `${Math.round(((m.confirmedAppointments + m.completedAppointments) / total) * 100)}%` : '—'
  const cancelRate = total > 0 ? `${Math.round((m.cancelledAppointments / total) * 100)}%` : '—'

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Analytics</h1>
          <p>Computed directly from SQLite appointment and enquiry tables. No website traffic, conversion, or revenue figures are fabricated.</p>
        </div>
        <select className="adm-select" style={{ width: 'auto' }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 365 days</option>
        </select>
      </div>
      {error && <div className="adm-alert adm-alert--error">{error}</div>}
      {!data ? (
        <div className="adm-card">Loading analytics…</div>
      ) : (
        <>
          <div className="adm-kpi-grid">
            <KpiCard label="Total Requests" value={total} note="Stored in SQLite" />
            <KpiCard label="Approval Rate" value={confirmRate} note="Confirmed + Completed / Total" />
            <KpiCard label="Cancellation Rate" value={cancelRate} note="Cancelled / Total" />
            <KpiCard label="External Traffic" value="Not connected" note="Connect GA4 / Plausible in prod" />
          </div>
          <div className="adm-two-col">
            <section className="adm-card">
              <h2 className="adm-card__title" style={{ marginBottom: 14 }}>Enquiry Pipeline</h2>
              <BarChart
                items={(data.enquiryBreakdown || []).map((e) => ({ label: e.status, count: e.count }))}
                emptyText="No enquiries recorded yet."
              />
            </section>
            <section className="adm-card">
              <h2 className="adm-card__title" style={{ marginBottom: 14 }}>Collection Interest</h2>
              <BarChart
                items={(data.collectionBreakdown || []).map((c) => ({ label: c.collection, count: c.count }))}
                emptyText="No collection-linked requests yet."
              />
            </section>
          </div>
        </>
      )}
    </>
  )
}
