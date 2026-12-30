import { useEffect, useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { useCatalog } from '../../context/CatalogContext'
import { adminFetch, downloadAdminCsv } from '../adminApi'
import { useAdmin } from '../AdminContext'
import { EmptyState, Modal, StatusBadge } from '../components/AdminPrimitives'

const EMPTY_FORM = {
  title: '',
  slug: '',
  collectionSlug: 'bridal-lehengas',
  description: '',
  image: '',
  imageAlt: '',
  priceMode: 'enquiry',
  priceAmount: '',
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
  conceptMedia: false,
}

export default function ProductsPage() {
  const { can, notify } = useAdmin()
  const { refreshCatalog } = useCatalog()
  const [products, setProducts] = useState([])
  const [collections, setCollections] = useState([])
  const [media, setMedia] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [error, setError] = useState('')
  const [modalMode, setModalMode] = useState(null) // 'create' | 'edit' | null
  const [editingSlug, setEditingSlug] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  async function load() {
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : ''
      const [pRes, cRes] = await Promise.all([
        adminFetch(`/api/admin/products${qs}`),
        adminFetch('/api/admin/collections'),
      ])
      setProducts(pRes.products || [])
      setCollections(cRes.collections || [])
      if (can('media:read')) {
        adminFetch('/api/admin/media').then((m) => setMedia(m.media || [])).catch(() => {})
      }
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load() }, [statusFilter])

  function openCreate() {
    setModalMode('create')
    setEditingSlug(null)
    setForm({ ...EMPTY_FORM, collectionSlug: collections[0]?.slug || 'bridal-lehengas' })
  }

  function openEdit(p) {
    setModalMode('edit')
    setEditingSlug(p.slug)
    setForm({
      title: p.title || '',
      slug: p.slug || '',
      collectionSlug: p.collection_slug || 'bridal-lehengas',
      description: p.description || '',
      image: p.image || '',
      imageAlt: p.image_alt || '',
      priceMode: p.price_mode || 'enquiry',
      priceAmount: p.price_amount ? String(p.price_amount) : '',
      status: p.status || 'draft',
      seoTitle: p.seo_title || '',
      seoDescription: p.seo_description || '',
      conceptMedia: Boolean(p.concept_media),
    })
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        priceAmount: form.priceMode === 'fixed' ? Number(form.priceAmount) || null : null,
      }
      if (modalMode === 'create') {
        await adminFetch('/api/admin/products', { method: 'POST', body: payload })
        notify(`Created "${form.title}" (${form.status}).`)
      } else {
        await adminFetch(`/api/admin/products/${encodeURIComponent(editingSlug)}`, { method: 'PATCH', body: payload })
        notify(`Updated "${form.title}".`)
      }
      setModalMode(null)
      await load()
      refreshCatalog()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function quickStatus(p, nextStatus) {
    try {
      await adminFetch(`/api/admin/products/${encodeURIComponent(p.slug)}`, { method: 'PATCH', body: { status: nextStatus } })
      notify(`"${p.title}" set to ${nextStatus}.`)
      await load()
      refreshCatalog()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  async function handleExport() {
    try {
      await downloadAdminCsv('/api/admin/exports/products.csv', 'prem-products.csv')
      notify('Exported products CSV.')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Products</h1>
          <p>Create, edit, publish, draft, or archive designs. Published updates sync immediately to the public storefront and booking API.</p>
        </div>
        <div className="adm-page-head__actions">
          {can('exports:catalogue') && (
            <button type="button" className="adm-btn adm-btn--secondary" onClick={handleExport}>
              <Download size={14} /> Export CSV
            </button>
          )}
          {can('products:write') && (
            <button type="button" className="adm-btn adm-btn--primary" onClick={openCreate}>
              <Plus size={15} /> Add product
            </button>
          )}
        </div>
      </div>

      <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
        <div className="adm-toolbar">
          <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by publication status">
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        {error && <div className="adm-alert adm-alert--error">{error}</div>}
        {products.length === 0 ? (
          <EmptyState title="No products found" description="Create a new design or adjust your status filter." />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Image</th><th>Title</th><th>Collection</th><th>Pricing</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.slug}>
                    <td>{p.image ? <img className="adm-thumb" src={p.image} alt="" /> : '—'}</td>
                    <td>
                      <strong>{p.title}</strong>
                      <div style={{ fontSize: 11, color: 'var(--palette-muted)' }}>/{p.slug}</div>
                    </td>
                    <td>{p.category}</td>
                    <td>{p.price_mode === 'fixed' && p.price_amount ? `₹${p.price_amount.toLocaleString('en-IN')}` : 'Price on Enquiry'}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {can('products:write') && (
                          <>
                            <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => openEdit(p)}>Edit</button>
                            {p.status !== 'published' ? (
                              <button type="button" className="adm-btn adm-btn--primary adm-btn--sm" onClick={() => quickStatus(p, 'published')}>Publish</button>
                            ) : (
                              <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={() => quickStatus(p, 'draft')}>Draft</button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalMode && (
        <Modal title={modalMode === 'create' ? 'Create Product' : `Edit ${editingSlug}`} onClose={() => setModalMode(null)}>
          <form onSubmit={handleSave} className="adm-form-grid">
            <label className="adm-field">
              <span>Title</span>
              <input className="adm-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>URL Slug {modalMode === 'edit' && <small>(locked to protect links)</small>}</span>
              <input
                className="adm-input"
                required
                disabled={modalMode === 'edit'}
                pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                placeholder="example-bridal-lehenga"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().trim() })}
              />
            </label>
            <label className="adm-field">
              <span>Collection</span>
              <select className="adm-select" value={form.collectionSlug} onChange={(e) => setForm({ ...form, collectionSlug: e.target.value })}>
                {collections.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
              </select>
            </label>
            <label className="adm-field">
              <span>Status</span>
              <select className="adm-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="draft">Draft (hidden from public)</option>
                <option value="published">Published (live)</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <label className="adm-field">
              <span>Pricing Mode</span>
              <select className="adm-select" value={form.priceMode} onChange={(e) => setForm({ ...form, priceMode: e.target.value })}>
                <option value="enquiry">Price on Enquiry</option>
                <option value="fixed">Fixed Price (INR)</option>
              </select>
            </label>
            <label className="adm-field">
              <span>Fixed Price (INR)</span>
              <input
                className="adm-input"
                type="number"
                min="1"
                disabled={form.priceMode !== 'fixed'}
                value={form.priceAmount}
                onChange={(e) => setForm({ ...form, priceAmount: e.target.value })}
                placeholder="Leave blank for enquiry"
              />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Primary Image URL</span>
              <input className="adm-input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/api/media/... or /assets/..." />
              {media.length > 0 && (
                <select
                  className="adm-select"
                  value=""
                  onChange={(e) => { if (e.target.value) setForm({ ...form, image: e.target.value }) }}
                  aria-label="Pick from uploaded media library"
                >
                  <option value="">Choose from Media Library…</option>
                  {media.map((m) => <option key={m.id} value={m.url}>{m.alt_text || m.filename}</option>)}
                </select>
              )}
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Image Alt Text</span>
              <input className="adm-input" value={form.imageAlt} onChange={(e) => setForm({ ...form, imageAlt: e.target.value })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Description</span>
              <textarea className="adm-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>SEO Title <small>Optional</small></span>
              <input className="adm-input" value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>SEO Description <small>Optional</small></span>
              <input className="adm-input" value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} />
            </label>
            <div className="adm-form-grid__full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn adm-btn--secondary" onClick={() => setModalMode(null)}>Cancel</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save product'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
