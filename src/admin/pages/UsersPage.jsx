import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { adminFetch } from '../adminApi'
import { ROLE_LABELS, useAdmin } from '../AdminContext'
import { Modal, StatusBadge } from '../components/AdminPrimitives'

const ROLES = ['owner', 'studio_manager', 'catalogue_manager', 'viewer']

export default function UsersPage() {
  const { notify } = useAdmin()
  const [users, setUsers] = useState([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'studio_manager', password: '' })
  const [error, setError] = useState('')

  async function load() {
    try {
      const res = await adminFetch('/api/admin/users')
      setUsers(res.users || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load() }, [])

  async function handleCreate(e) {
    e.preventDefault()
    try {
      await adminFetch('/api/admin/users', { method: 'POST', body: form })
      notify(`Created ${ROLE_LABELS[form.role]} account for ${form.email}.`)
      setModalOpen(false)
      setForm({ name: '', email: '', role: 'studio_manager', password: '' })
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  async function updateUser(id, patch) {
    try {
      await adminFetch(`/api/admin/users/${id}`, { method: 'PATCH', body: patch })
      notify('Staff account updated.')
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Staff & Roles</h1>
          <p>Owner-only RBAC management. Passwords are stored exclusively as salted <code>scrypt</code> hashes and never shown. The last active Owner cannot be deactivated.</p>
        </div>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setModalOpen(true)}>
          <Plus size={15} /> Add staff user
        </button>
      </div>

      {error && <div className="adm-alert adm-alert--error">{error}</div>}

      <section className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th><th /></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td>
                    <select className="adm-select" style={{ minHeight: 32, width: 'auto' }} value={u.role} onChange={(e) => updateUser(u.id, { role: e.target.value })}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </select>
                  </td>
                  <td><StatusBadge status={u.isActive ? 'Active' : 'Inactive'} /></td>
                  <td>{u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Never'}</td>
                  <td>
                    <button
                      type="button"
                      className={`adm-btn adm-btn--sm ${u.isActive ? 'adm-btn--danger' : 'adm-btn--secondary'}`}
                      onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                    >
                      {u.isActive ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <Modal title="Provision Staff Account" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
            <label className="adm-field">
              <span>Full Name</span>
              <input className="adm-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Email</span>
              <input className="adm-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Role</span>
              <select className="adm-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </label>
            <label className="adm-field">
              <span>Initial Password <small>(min 10 characters)</small></span>
              <input className="adm-input" type="password" minLength={10} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </label>
            <button type="submit" className="adm-btn adm-btn--primary">Create account</button>
          </form>
        </Modal>
      )}
    </>
  )
}
