import { useEffect, useState } from 'react'
import { useCatalog } from '../../context/CatalogContext'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'

export default function SettingsPage() {
  const { can, notify } = useAdmin()
  const { refreshCatalog } = useCatalog()
  const [form, setForm] = useState(null)
  const [meta, setMeta] = useState({ notificationsConfigured: false, adminTokenConfigured: false })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    adminFetch('/api/admin/settings')
      .then((res) => {
        const s = res.settings
        setForm({
          studioName: s.studio_name || '',
          instagramHandle: s.instagram_handle || '',
          instagramUrl: s.instagram_url || '',
          studioVisitCopy: s.studio_visit_copy || '',
          footerTagline: s.footer_tagline || 'Elegance, made unforgettable.',
          verifiedAddress: s.verified_address || '',
          verifiedPhone: s.verified_phone || '',
          verifiedEmail: s.verified_email || '',
          businessHours: s.business_hours || '',
          mapsUrl: s.maps_url || '',
        })
        setMeta({
          notificationsConfigured: Boolean(res.notificationsConfigured),
          adminTokenConfigured: Boolean(res.adminTokenConfigured),
        })
      })
      .catch((err) => setError(err.message))
  }, [])

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await adminFetch('/api/admin/settings', { method: 'PATCH', body: form })
      notify('Studio settings saved and synced.')
      refreshCatalog()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const readOnly = !can('settings:write')

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Settings</h1>
          <p>Update studio display details and optional verified contact information. Secrets and API keys are never displayed or edited in browser code.</p>
        </div>
      </div>

      {error && <div className="adm-alert adm-alert--error">{error}</div>}
      {!form ? (
        <div className="adm-card">Loading settings…</div>
      ) : (
        <>
          <form className="adm-card adm-form-grid" onSubmit={handleSave} style={{ maxWidth: 820 }}>
            <label className="adm-field">
              <span>Studio Display Name</span>
              <input className="adm-input" disabled={readOnly} value={form.studioName} onChange={(e) => setForm({ ...form, studioName: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Instagram Handle</span>
              <input className="adm-input" disabled={readOnly} value={form.instagramHandle} onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Official Instagram URL</span>
              <input className="adm-input" type="url" disabled={readOnly} value={form.instagramUrl} onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Studio Visit Copy</span>
              <input className="adm-input" disabled={readOnly} value={form.studioVisitCopy} onChange={(e) => setForm({ ...form, studioVisitCopy: e.target.value })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Footer Tagline</span>
              <input className="adm-input" disabled={readOnly} value={form.footerTagline} onChange={(e) => setForm({ ...form, footerTagline: e.target.value })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Verified Studio Address <small>(leave blank until confirmed)</small></span>
              <input className="adm-input" disabled={readOnly} value={form.verifiedAddress} onChange={(e) => setForm({ ...form, verifiedAddress: e.target.value })} />
            </label>
            <label className="adm-field adm-form-grid__full">
              <span>Verified Maps / Directions URL <small>(https:// only; leave blank until address verified)</small></span>
              <input className="adm-input" type="url" disabled={readOnly} value={form.mapsUrl} onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Verified Business Hours <small>Optional</small></span>
              <input className="adm-input" disabled={readOnly} value={form.businessHours} onChange={(e) => setForm({ ...form, businessHours: e.target.value })} placeholder="Leave blank until confirmed" />
            </label>
            <label className="adm-field">
              <span>Verified Phone <small>Optional</small></span>
              <input className="adm-input" disabled={readOnly} value={form.verifiedPhone} onChange={(e) => setForm({ ...form, verifiedPhone: e.target.value })} />
            </label>
            <label className="adm-field">
              <span>Verified Email <small>Optional</small></span>
              <input className="adm-input" type="email" disabled={readOnly} value={form.verifiedEmail} onChange={(e) => setForm({ ...form, verifiedEmail: e.target.value })} />
            </label>
            {!readOnly && (
              <div className="adm-form-grid__full">
                <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save settings'}
                </button>
              </div>
            )}
          </form>

          <section className="adm-card" style={{ maxWidth: 820, display: 'grid', gap: 10 }}>
            <h2 className="adm-card__title">Integration Status (Read-Only)</h2>
            <dl className="adm-meta-list">
              <div><dt>WhatsApp / Email Provider</dt><dd>{meta.notificationsConfigured ? 'Configured' : 'Pending provider setup'}</dd></div>
              <div><dt>Env Bearer Token Auth</dt><dd>{meta.adminTokenConfigured ? 'Configured (APPOINTMENT_ADMIN_TOKEN)' : 'Not set (using SQLite users)'}</dd></div>
              <div><dt>Database Engine</dt><dd>Local SQLite (WAL mode) — migrate to Postgres/Turso on serverless</dd></div>
              <div><dt>Media Storage</dt><dd>Local disk uploads — connect S3/R2 on serverless</dd></div>
            </dl>
          </section>
        </>
      )}
    </>
  )
}
