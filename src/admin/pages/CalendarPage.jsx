import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { adminFetch } from '../adminApi'
import { EmptyState, StatusBadge } from '../components/AdminPrimitives'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toIsoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function CalendarPage() {
  const [appointments, setAppointments] = useState([])
  const [config, setConfig] = useState(null)
  const [view, setView] = useState('month')
  const [cursor, setCursor] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(() => toIsoDate(new Date()))
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      adminFetch('/api/admin/appointments'),
      adminFetch('/api/admin/availability'),
    ])
      .then(([apptRes, availRes]) => {
        setAppointments(apptRes.appointments || [])
        setConfig(availRes.availability || null)
      })
      .catch((err) => setError(err.message))
  }, [])

  const byDate = useMemo(() => {
    const map = new Map()
    for (const a of appointments) {
      if (!map.has(a.preferredDate)) map.set(a.preferredDate, [])
      map.get(a.preferredDate).push(a)
    }
    return map
  }, [appointments])

  const blockedSet = useMemo(() => new Set([...(config?.blockedDates || []), ...(config?.holidays || [])]), [config])
  const todayIso = toIsoDate(new Date())

  const monthCells = useMemo(() => {
    const year = cursor.getFullYear()
    const month = cursor.getMonth()
    const first = new Date(year, month, 1)
    const startOffset = first.getDay()
    const startDate = new Date(year, month, 1 - startOffset)
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(startDate)
      d.setDate(startDate.getDate() + i)
      return { date: d, iso: toIsoDate(d), inMonth: d.getMonth() === month }
    })
  }, [cursor])

  const weekCells = useMemo(() => {
    const d = new Date(`${selectedDate}T12:00:00`)
    const sunday = new Date(d)
    sunday.setDate(d.getDate() - d.getDay())
    return Array.from({ length: 7 }, (_, i) => {
      const cur = new Date(sunday)
      cur.setDate(sunday.getDate() + i)
      return { date: cur, iso: toIsoDate(cur), inMonth: true }
    })
  }, [selectedDate])

  function shift(delta) {
    if (view === 'month') {
      const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1)
      setCursor(next)
    } else if (view === 'week') {
      const next = new Date(`${selectedDate}T12:00:00`)
      next.setDate(next.getDate() + delta * 7)
      setSelectedDate(toIsoDate(next))
      setCursor(next)
    } else {
      const next = new Date(`${selectedDate}T12:00:00`)
      next.setDate(next.getDate() + delta)
      setSelectedDate(toIsoDate(next))
      setCursor(next)
    }
  }

  function jumpToday() {
    const now = new Date()
    setCursor(now)
    setSelectedDate(toIsoDate(now))
  }

  const dayList = byDate.get(selectedDate) || []
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Appointment Calendar</h1>
          <p>
            Timezone: <strong>{config?.timezone || 'Asia/Kolkata'}</strong> ·{' '}
            {config?.isLiveSlotsConfigured ? `Live capacity ${config.slotCapacity}/slot` : 'Preferred-date request mode (hours pending studio confirmation)'}
          </p>
        </div>
        <div className="adm-page-head__actions">
          <div style={{ display: 'flex', gap: 4 }}>
            {['month', 'week', 'day'].map((m) => (
              <button
                key={m}
                type="button"
                className={`adm-btn adm-btn--sm ${view === m ? 'adm-btn--primary' : 'adm-btn--secondary'}`}
                onClick={() => setView(m)}
              >
                {m[0].toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
          <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={jumpToday}>Today</button>
          <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => shift(-1)} aria-label="Previous">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => shift(1)} aria-label="Next">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {error && <div className="adm-alert adm-alert--error" role="alert">{error}</div>}

      <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
        <div className="adm-card__head" style={{ marginBottom: 0 }}>
          <h2 className="adm-card__title">{view === 'day' ? selectedDate : monthLabel}</h2>
          <small style={{ color: 'var(--palette-muted)' }}>{appointments.length} total requests loaded</small>
        </div>

        {(view === 'month' || view === 'week') && (
          <div className="adm-cal-grid">
            {WEEKDAYS.map((w) => <div key={w} className="adm-cal-head">{w}</div>)}
            {(view === 'month' ? monthCells : weekCells).map((cell) => {
              const items = byDate.get(cell.iso) || []
              const blocked = blockedSet.has(cell.iso)
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`adm-cal-day${cell.inMonth ? '' : ' adm-cal-day--muted'}${cell.iso === todayIso ? ' adm-cal-day--today' : ''}${blocked ? ' adm-cal-day--blocked' : ''}`}
                  style={cell.iso === selectedDate ? { borderColor: 'var(--palette-burgundy)', borderWidth: 2 } : undefined}
                >
                  <span className="adm-cal-day__num">{cell.date.getDate()}</span>
                  {blocked && <span className="adm-cal-pill" style={{ borderLeftColor: 'var(--palette-error)' }}>Blocked</span>}
                  {items.slice(0, 2).map((a) => (
                    <span key={a.bookingReference} className="adm-cal-pill">
                      {a.timeSlot ? `${a.timeSlot} ` : ''}{a.customerName}
                    </span>
                  ))}
                  {items.length > 2 && <span style={{ fontSize: 10, color: 'var(--palette-muted)' }}>+{items.length - 2} more</span>}
                </button>
              )
            })}
          </div>
        )}

        <div style={{ borderTop: '1px solid var(--palette-border)', paddingTop: 14 }}>
          <h3 style={{ margin: '0 0 10px', fontFamily: 'var(--font-serif)', fontSize: 20, color: 'var(--palette-burgundy)' }}>
            Schedule for {selectedDate} {blockedSet.has(selectedDate) ? '· Blocked Date' : ''}
          </h3>
          {dayList.length === 0 ? (
            <EmptyState title="No viewing requests on this date" description="Select another highlighted day or switch view to inspect upcoming requests." />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr><th>Ref</th><th>Time</th><th>Customer</th><th>Occasion</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {dayList.map((a) => (
                    <tr key={a.bookingReference}>
                      <td><strong>{a.bookingReference}</strong></td>
                      <td>{a.timeSlot || 'Flexible'}</td>
                      <td>{a.customerName}</td>
                      <td>{a.occasion}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
