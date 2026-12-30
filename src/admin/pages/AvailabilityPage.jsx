import { useEffect, useState } from 'react'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function AvailabilityPage() {
  const { can, notify } = useAdmin()
  const [form, setForm] = useState(null)
  const [blockedText, setBlockedText] = useState('')
  const [holidaysText, setHolidaysText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    adminFetch('/api/admin/availability')
      .then((res) => {
        setForm(res.availability)
        setBlockedText((res.availability.blockedDates || []).join('\n'))
        setHolidaysText((res.availability.holidays || []).join('\n'))
      })
      .catch((err) => setError(err.message))
  }, [])

  function toggleDay(day) {
    setForm((cur) => {
      const has = cur.workingDays.includes(day)
      const next = has ? cur.workingDays.filter((d) => d !== day) : [...cur.workingDays, day].sort()
      return { ...cur, workingDays: next }
    })
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        ...form,
        slotIntervalMinutes: Number(form.slotIntervalMinutes),
        durationMinutes: Number(form.durationMinutes),
        slotCapacity: Number(form.slotCapacity),
        bufferMinutes: Number(form.bufferMinutes),
        advanceWindowDays: Number(form.advanceWindowDays),
        minNoticeHours: Number(form.minNoticeHours),
        blockedDates: blockedText.split(/[\n,]/).map((s) => s.trim()).filter(Boolean),
        holidays: holidaysText.split(/[\n,]/).map((s) => s.trim()).filter(Boolean),
      }
      const res = await adminFetch('/api/admin/availability', { method: 'PATCH', body: payload })
      setForm(res.availability)
      notify('Studio availability settings saved.')
    } catch (err) {
      setError(err.message)
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const readOnly = !can('availability:write')

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Availability & Schedule</h1>
          <p>Keep live time-slot selection off until studio hours are formally verified. When enabled, customers book real capacity-checked slots.</p>
        </div>
      </div>

      {error && <div className="adm-alert adm-alert--error">{error}</div>}
      {!form ? (
        <div className="adm-card">Loading schedule settings…</div>
      ) : (
        <form className="adm-card" onSubmit={handleSave} style={{ display: 'grid', gap: 16, maxWidth: 820 }}>
          <div className="adm-alert adm-alert--info">
            Current mode: <strong>{form.isLiveSlotsConfigured ? 'Live time slots enabled' : 'Preferred date request mode (unverified hours)'}</strong>
          </div>

          <label className="adm-checkbox">
            <input
              type="checkbox"
              disabled={readOnly}
              checked={Boolean(form.isLiveSlotsConfigured)}
              onChange={(e) => setForm({ ...form, isLiveSlotsConfigured: e.target.checked })}
            />
            <span>Enable live time-slot picker on public booking form (only after confirming real studio hours)</span>
          </label>

          <div className="adm-field">
            <span>Working Days</span>
            <div className="adm-days-picker">
              {DAY_LABELS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  disabled={readOnly}
                  className={`adm-day-chip${form.workingDays.includes(idx) ? ' is-active' : ''}`}
                  onClick={() => toggleDay(idx)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Timezone (IANA)</span>
              <input className="adm-input" disabled={readOnly} value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Slot Capacity (concurrent appointments)</span>
              <input className="adm-input" type="number" min="1" max="20" disabled={readOnly} value={form.slotCapacity} onChange={(e) => setForm({ ...form, slotCapacity: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Open Time (HH:MM)</span>
              <input className="adm-input" disabled={readOnly} value={form.openTime} onChange={(e) => setForm({ ...form, openTime: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Close Time (HH:MM)</span>
              <input className="adm-input" disabled={readOnly} value={form.closeTime} onChange={(e) => setForm({ ...form, closeTime: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Slot Interval (mins)</span>
              <input className="adm-input" type="number" min="15" max="240" disabled={readOnly} value={form.slotIntervalMinutes} onChange={(e) => setForm({ ...form, slotIntervalMinutes: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Duration (mins)</span>
              <input className="adm-input" type="number" min="15" max="240" disabled={readOnly} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Buffer Between Slots (mins)</span>
              <input className="adm-input" type="number" min="0" max="120" disabled={readOnly} value={form.bufferMinutes} onChange={(e) => setForm({ ...form, bufferMinutes: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Advance Window (days)</span>
              <input className="adm-input" type="number" min="1" max="365" disabled={readOnly} value={form.advanceWindowDays} onChange={(e) => setForm({ ...form, advanceWindowDays: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Blocked Dates (YYYY-MM-DD per line)</span>
              <textarea className="adm-textarea" disabled={readOnly} value={blockedText} onChange={(e) => setBlockedText(e.target.value)} />
            </label>
            <label className="adm-field">
              <span>Holiday Overrides (YYYY-MM-DD per line)</span>
              <textarea className="adm-textarea" disabled={readOnly} value={holidaysText} onChange={(e) => setHolidaysText(e.target.value)} />
            </label>
          </div>

          <label className="adm-checkbox">
            <input
              type="checkbox"
              disabled={readOnly}
              checked={Boolean(form.pendingReservesCapacity)}
              onChange={(e) => setForm({ ...form, pendingReservesCapacity: e.target.checked })}
            />
            <span>Pending requests reserve slot capacity until reviewed</span>
          </label>

          {!readOnly && (
            <div>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save availability rules'}
              </button>
            </div>
          )}
        </form>
      )}
    </>
  )
}
