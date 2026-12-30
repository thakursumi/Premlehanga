import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'
import { EmptyState, Modal, StatusBadge } from '../components/AdminPrimitives'

const ENQUIRY_STATUSES = ['New', 'Contacted', 'Follow-up Required', 'Appointment Requested', 'Converted', 'Closed']

export default function EnquiriesPage() {
  const { can, notify } = useAdmin()
  const [rows, setRows] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ customerName: '', contact: '', enquiryType: 'instagram', sourcePage: 'instagram', assignedTo: '', followUpDate: '', note: '' })

  async function load(status = statusFilter) {
    try {
      const q = status ? `?status=${encodeURIComponent(status)}` : ''
      const res = await adminFetch(`/api/admin/enquiries${q}`)
      setRows(res.enquiries || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load(statusFilter) }, [statusFilter])

  async function handleCreate(e) {
    e.preventDefault()
    try {
      await adminFetch('/api/admin/enquiries', { method: 'POST', body: form })
      notify('Enquiry logged.')
      setModalOpen(false)
      setForm({ customerName: '', contact: '', enquiryType: 'instagram', sourcePage: 'instagram', assignedTo: '', followUpDate: '', note: '' })
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  async function updateStatus(id, nextStatus) {
    try {
      await adminFetch(`/api/admin/enquiries/${id}`, { method: 'PATCH', body: { status: nextStatus } })
      notify(`Updated enquiry status to ${nextStatus}.`)
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Enquiries</h1>
          <p>Track Instagram DMs, phone calls, and walk-in studio enquiries alongside follow-up progress.</p>
        </div>
        {can('enquiries:write') && (
          <button type="button" className="adm-btn adm-btn--primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Log enquiry
          </button>
        )}
      </div>

      <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
        <div className="adm-toolbar">
          <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter enquiries by status">
            <option value="">All statuses</option>
            {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {error && <div className="adm-alert adm-alert--error">{error}</div>}
        {rows.length === 0 ? (
          <EmptyState title="No enquiries recorded" description="Use Log enquiry to capture phone, WhatsApp, or Instagram DM leads." />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Customer</th><th>Contact</th><th>Source</th><th>Assigned</th><th>Follow-up</th><th>Note</th><th>Status</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.customer_name}</strong></td>
                    <td>{r.contact}</td>
                    <td>{r.enquiry_type}</td>
                    <td>{r.assigned_to || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{r.follow_up_date || '—'}</td>
                    <td style={{ maxWidth: 260 }}>{r.note || '—'}</td>
                    <td>
                      {can('enquiries:write') ? (
                        <select className="adm-select" style={{ minHeight: 32, width: 'auto' }} value={r.status} onChange={(e) => updateStatus(r.id, e.target.value)}>
                          {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : <StatusBadge status={r.status} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <Modal title="Log Studio Enquiry" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
            <label className="adm-field">
              <span>Customer Name</span>
              <input className="adm-input" required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Phone, Email, or Instagram Handle</span>
              <input className="adm-input" required value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Channel</span>
              <select className="adm-select" value={form.enquiryType} onChange={(e) => setForm({ ...form, enquiryType: e.target.value })}>
                <option value="instagram">Instagram DM</option>
                <option value="phone">Phone call</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="walk-in">Walk-in</option>
              </select>
            </label>
            <label className="adm-field">
              <span>Assigned Staff <small>Optional</small></span>
              <input className="adm-input" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="Staff member name" />
            </label>
            <label className="adm-field">
              <span>Follow-up Date <small>Optional</small></span>
              <input className="adm-input" type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Note</span>
              <textarea className="adm-textarea" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <button type="submit" className="adm-btn adm-btn--primary">Save enquiry</button>
          </form>
        </Modal>
      )}
    </>
  )
}
