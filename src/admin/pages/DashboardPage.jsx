import { useEffect, useState } from 'react'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'
import { BarChart, EmptyState, KpiCard, StatusBadge } from '../components/AdminPrimitives'

export default function DashboardPage() {
  const { can } = useAdmin()
  const [data, setData] = useState(null)
  const [days, setDays] = useState(30)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load(rangeDays = days) {
    setLoading(true)
    setError('')
    try {
      const res = await adminFetch(`/api/admin/dashboard?days=${rangeDays}`)
      setData(res)
    } catch (err) {
      setError(err.message || 'Could not load dashboard metrics.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(days)
  }, [days])

  const m = data?.metrics

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Studio Dashboard</h1>
          <p>Live SQLite metrics for Prem Lehanga Studio ({data?.timezone || 'Asia/Kolkata'}). Zero placeholder statistics or estimated revenue.</p>
        </div>
        <div className="adm-page-head__actions">
          <select className="adm-select" style={{ width: 'auto' }} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Trend date range">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button type="button" className="adm-btn adm-btn--secondary" onClick={() => load(days)}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="adm-alert adm-alert--error" role="alert">{error}</div>}

      {loading && !data ? (
        <div className="adm-card">Loading live metrics…</div>
      ) : m && (
        <>
          <div className="adm-kpi-grid">
            <KpiCard label="Total Requests" value={m.totalAppointments} note="All recorded appointments" />
            <KpiCard label="Pending Review" value={m.pendingRequests} note="Awaiting confirmation" />
            <KpiCard label="Confirmed" value={m.confirmedAppointments} note="Approved by studio" />
            <KpiCard label="Today" value={m.todayAppointments} note={data.today} />
            <KpiCard label="Upcoming" value={m.upcomingAppointments} note="Pending / Confirmed / Rescheduled" />
            <KpiCard label="Enquiries" value={m.totalEnquiries} note="Studio enquiries logged" />
            <KpiCard label="Published Designs" value={m.publishedProducts} note={`${m.draftProducts} drafts`} />
            <KpiCard label="Active Collections" value={m.activeCollections} note="Visible on storefront" />
          </div>

          <div className="adm-two-col">
            <section className="adm-card">
              <div className="adm-card__head">
                <h2 className="adm-card__title">Appointment Status Distribution</h2>
                {can('appointments:read') && (
                  <Link to="/admin/appointments" className="adm-btn adm-btn--secondary adm-btn--sm">
                    Manage <ArrowRight size={13} />
                  </Link>
                )}
              </div>
              <BarChart
                items={(data.statusDistribution || []).map((s) => ({ label: s.status, count: s.count }))}
                emptyText="No appointment requests recorded yet."
              />
            </section>

            <section className="adm-card">
              <div className="adm-card__head">
                <h2 className="adm-card__title">Requests by Collection</h2>
              </div>
              <BarChart
                items={(data.collectionBreakdown || []).map((c) => ({ label: c.collection, count: c.count }))}
                emptyText="No collection-linked requests yet."
              />
            </section>
          </div>

          <div className="adm-two-col">
            <section className="adm-card">
              <div className="adm-card__head">
                <h2 className="adm-card__title">Upcoming Private Viewings</h2>
                {can('appointments:read') && (
                  <Link to="/admin/appointments/calendar" className="adm-btn adm-btn--secondary adm-btn--sm">
                    Calendar <ArrowRight size={13} />
                  </Link>
                )}
              </div>
              {data.upcomingAppointments?.length ? (
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr><th>Ref</th><th>Customer</th><th>Date</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {data.upcomingAppointments.map((a) => (
                        <tr key={a.booking_reference}>
                          <td><strong>{a.booking_reference}</strong></td>
                          <td>{a.customer_name}</td>
                          <td>{a.preferred_date}{a.time_slot ? ` · ${a.time_slot}` : ''}</td>
                          <td><StatusBadge status={a.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No upcoming viewings" description="New requests submitted on /contact will appear here immediately." />
              )}
            </section>

            <section className="adm-card">
              <div className="adm-card__head">
                <h2 className="adm-card__title">Recent Enquiries</h2>
                {can('enquiries:read') && (
                  <Link to="/admin/enquiries" className="adm-btn adm-btn--secondary adm-btn--sm">
                    View all <ArrowRight size={13} />
                  </Link>
                )}
              </div>
              {data.recentEnquiries?.length ? (
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr><th>Customer</th><th>Type</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {data.recentEnquiries.map((e) => (
                        <tr key={e.id}>
                          <td>{e.customer_name}</td>
                          <td>{e.enquiry_type}</td>
                          <td><StatusBadge status={e.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No enquiries yet" description="Log phone, walk-in, or Instagram enquiries from the Enquiries tab." />
              )}
            </section>
          </div>

          <section className="adm-card">
            <div className="adm-card__head">
              <h2 className="adm-card__title">Daily Request Volume ({data.rangeDays} days)</h2>
            </div>
            <BarChart
              items={(data.trendByDay || []).map((t) => ({ label: t.day, count: t.count }))}
              emptyText="No appointment requests created in the selected date range."
            />
          </section>
        </>
      )}
    </>
  )
}
