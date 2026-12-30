import { useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'
import {
  cancelAppointmentRequest,
  lookupAppointmentRequest,
  rescheduleAppointmentRequest,
} from '../utils/appointmentApi'
import { localDateInputValue } from '../utils/dates'

export default function BookingLookup() {
  const [bookingReference, setBookingReference] = useState('')
  const [verification, setVerification] = useState('')
  const [mode, setMode] = useState('phone') // 'phone' | 'token'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState(null)
  const [newDate, setNewDate] = useState('')
  const [acting, setActing] = useState(false)

  function getAuthPayload() {
    const base = { bookingReference: bookingReference.trim().toUpperCase() }
    if (mode === 'token') base.lookupToken = verification.trim()
    else base.phone = verification.trim()
    return base
  }

  async function handleLookup(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setResult(null)
    if (!bookingReference.trim() || !verification.trim()) {
      setError('Enter both your booking reference and phone number (or lookup token).')
      return
    }
    setLoading(true)
    try {
      const data = await lookupAppointmentRequest(getAuthPayload())
      setResult(data.appointment)
      setNewDate(data.appointment.preferredDate)
    } catch (err) {
      setError(err?.message || 'Unable to locate an appointment request.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCancel() {
    if (!result) return
    setActing(true)
    setError('')
    setNotice('')
    try {
      const data = await cancelAppointmentRequest({
        ...getAuthPayload(),
        reason: 'Cancelled by customer via lookup',
      })
      setResult(data.appointment)
      setNotice('Your appointment request has been cancelled.')
    } catch (err) {
      setError(err?.message || 'Unable to cancel this request.')
    } finally {
      setActing(false)
    }
  }

  async function handleReschedule() {
    if (!result || !newDate) return
    setActing(true)
    setError('')
    setNotice('')
    try {
      const data = await rescheduleAppointmentRequest({
        ...getAuthPayload(),
        preferredDate: newDate,
      })
      setResult(data.appointment)
      setNotice('Your appointment request date has been updated.')
    } catch (err) {
      setError(err?.message || 'Unable to reschedule this request.')
    } finally {
      setActing(false)
    }
  }

  const canModify = result && ['Pending', 'Confirmed', 'Rescheduled'].includes(result.status)

  return (
    <section className="lookup-section" aria-label="Manage an existing appointment request">
      <div className="lookup-section__inner">
        <div className="lookup-section__intro">
          <p className="eyebrow">Manage your request</p>
          <h2>Check status or <em>update your date.</em></h2>
          <p>
            Look up a previously submitted request using your booking reference together with your phone number or private lookup token. References alone never expose customer details.
          </p>
        </div>

        <div className="lookup-card">
          <form className="lookup-form" onSubmit={handleLookup} noValidate>
            <label>
              <span>Booking reference</span>
              <input
                value={bookingReference}
                onChange={(e) => setBookingReference(e.target.value)}
                placeholder="PLS-20300518-XXXXXX"
                autoComplete="off"
              />
            </label>
            <label>
              <span>Verify with</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                style={{ minHeight: 46, padding: '0 10px', border: 'var(--border-subtle)', background: 'var(--palette-ivory)', fontSize: 16 }}
              >
                <option value="phone">Phone number</option>
                <option value="token">Private lookup token</option>
              </select>
            </label>
            <label className="lookup-form__wide">
              <span>{mode === 'token' ? 'Private lookup token' : 'Phone number used on request'}</span>
              <input
                value={verification}
                onChange={(e) => setVerification(e.target.value)}
                placeholder={mode === 'token' ? 'Paste lookup token' : '+91 98765 43210'}
                autoComplete="off"
              />
            </label>
            <div className="lookup-form__wide">
              <button type="submit" className="button button--burgundy" disabled={loading}>
                <Search size={15} /> {loading ? 'Looking up…' : 'Find request'} <ArrowUpRight size={14} />
              </button>
            </div>
          </form>

          {error && <p className="field-error" role="alert">{error}</p>}
          {notice && <p className="editorial-note" role="status" style={{ margin: 0, color: 'var(--palette-burgundy)' }}>{notice}</p>}

          {result && (
            <div className="lookup-result" role="status">
              <div className="lookup-result__head">
                <strong>{result.bookingReference}</strong>
                <span className="lookup-result__status">{result.status}</span>
              </div>
              <dl className="lookup-result__grid">
                <div><dt>Requested date</dt><dd>{result.preferredDate}</dd></div>
                {result.timeSlot && <div><dt>Time slot</dt><dd>{result.timeSlot} ({result.timezone})</dd></div>}
                <div><dt>Occasion</dt><dd>{result.occasion}</dd></div>
                <div><dt>Phone</dt><dd>{result.phoneMasked}</dd></div>
                {result.collectionTitle && <div><dt>Collection</dt><dd>{result.collectionTitle}</dd></div>}
                {result.products?.length > 0 && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <dt>Designs</dt>
                    <dd>{result.products.map((p) => p.title).join(', ')}</dd>
                  </div>
                )}
              </dl>

              {canModify && (
                <div className="lookup-manage-row">
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--text-caption)' }}>
                    <span>Request new date</span>
                    <input
                      type="date"
                      min={localDateInputValue()}
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                    />
                  </label>
                  <button type="button" className="button button--outline-dark" disabled={acting || !newDate} onClick={handleReschedule}>
                    Reschedule date
                  </button>
                  <button type="button" className="button button--outline-dark" disabled={acting} onClick={handleCancel}>
                    Cancel request
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
