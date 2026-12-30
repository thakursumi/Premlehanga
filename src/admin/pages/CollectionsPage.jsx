import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { useCatalog } from '../../context/CatalogContext'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'
import { Modal, StatusBadge } from '../components/AdminPrimitives'

const EMPTY = { slug: '', title: '', short: '', image: '', imageAlt: '', isPublished: true, sortOrder: 0 }

export default function CollectionsPage() {
  const { can, notify } = useAdmin()
  const { refreshCatalog } = useCatalog()
  const [collections, setCollections] = useState([])
  const [mode, setMode] = useState(null)
  const [editingSlug, setEditingSlug] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  async function load() {
    try {
      const res = await adminFetch('/api/admin/collections')
      setCollections(res.collections || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load() }, [])

  function openEdit(c) {
    setMode('edit')
    setEditingSlug(c.slug)
    setForm({
      slug: c.slug,
      title: c.title,
      short: c.short || '',
      image: c.image || '',
      imageAlt: c.image_alt || '',
      isPublished: Boolean(c.is_published),
      sortOrder: c.sort_order ?? 0,
    })
  }

  async function handleSave(e) {
    e.preventDefault()
    try {
      if (mode === 'create') {
        await adminFetch('/api/admin/collections', { method: 'POST', body: form })
        notify(`Collection "${form.title}" created.`)
      } else {
        await adminFetch(`/api/admin/collections/${encodeURIComponent(editingSlug)}`, { method: 'PATCH', body: form })
        notify(`Collection "${form.title}" updated.`)
      }
      setMode(null)
      await load()
      refreshCatalog()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Collections</h1>
          <p>Organize storefront categories, reorder edits, and control publication visibility. Renaming keeps product categories synchronized.</p>
        </div>
        {can('collections:write') && (
          <button type="button" className="adm-btn adm-btn--primary" onClick={() => { setMode('create'); setForm(EMPTY) }}>
            <Plus size={15} /> Add collection
          </button>
        )}
      </div>

      {error && <div className="adm-alert adm-alert--error">{error}</div>}

      <section className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Cover</th><th>Order</th><th>Title</th><th>Products</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {collections.map((c) => (
                <tr key={c.slug}>
                  <td>{c.image ? <img className="adm-thumb" src={c.image} alt="" /> : '—'}</td>
                  <td>{c.sort_order}</td>
                  <td>
                    <strong>{c.title}</strong>
                    <div style={{ fontSize: 11, color: 'var(--palette-muted)' }}>/{c.slug}</div>
                  </td>
                  <td>{c.product_count ?? 0}</td>
                  <td><StatusBadge status={c.is_published ? 'Published' : 'Draft'} /></td>
                  <td>
                    {can('collections:write') && (
                      <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => openEdit(c)}>Edit</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {mode && (
        <Modal title={mode === 'create' ? 'Create Collection' : `Edit ${editingSlug}`} onClose={() => setMode(null)}>
          <form onSubmit={handleSave} className="adm-form-grid">
            <label className="adm-field">
              <span>Title</span>
              <input className="adm-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Slug</span>
              <input className="adm-input" required disabled={mode === 'edit'} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().trim() })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Short Tagline</span>
              <input className="adm-input" value={form.short} onChange={(e) => setForm({ ...form, short: e.target.value })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Cover Image URL</span>
              <input className="adm-input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Display Order</span>
              <input className="adm-input" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
            </label>
            <label className="adm-checkbox" style={{ alignSelf: 'end', paddingBottom: 10 }}>
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
              <span>Published on storefront</span>
            </label>
            <div className="adm-form-grid__full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn adm-btn--secondary" onClick={() => setMode(null)}>Cancel</button>
              <button type="submit" className="adm-btn adm-btn--primary">Save collection</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
