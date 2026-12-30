import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useCatalog } from '../../context/CatalogContext'
import { DEFAULT_FAQS, FAQ_CATEGORIES } from '../../data/businessContent'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'

const POLICY_SLUGS = [
  { slug: 'privacy-policy', label: 'Privacy Policy' },
  { slug: 'terms-and-conditions', label: 'Terms & Conditions' },
  { slug: 'appointment-policy', label: 'Appointment Policy' },
]

export default function ContentPage() {
  const { can, notify } = useAdmin()
  const { refreshCatalog } = useCatalog()
  const [tab, setTab] = useState('announcement') // 'announcement' | 'faq' | 'policies'

  // Announcement state
  const [enabled, setEnabled] = useState(true)
  const [itemsText, setItemsText] = useState('')
  const [annStatus, setAnnStatus] = useState('published')

  // FAQ state
  const [faqItems, setFaqItems] = useState(DEFAULT_FAQS)
  const [faqStatus, setFaqStatus] = useState('published')

  // Policies state
  const [policyEntries, setPolicyEntries] = useState({
    'privacy-policy': { status: 'draft', lastUpdated: '', intro: '' },
    'terms-and-conditions': { status: 'draft', lastUpdated: '', intro: '' },
    'appointment-policy': { status: 'draft', lastUpdated: '', intro: '' },
  })

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    adminFetch('/api/admin/content')
      .then((res) => {
        const ann = res.content?.announcement
        if (ann) {
          setEnabled(ann.enabled !== false)
          setItemsText((ann.items || []).join('\n'))
          setAnnStatus(ann.status || 'published')
        }
        const faq = res.content?.faq
        if (faq && Array.isArray(faq.items) && faq.items.length > 0) {
          setFaqItems(faq.items)
          setFaqStatus(faq.status || 'published')
        }
        const pol = res.content?.policies
        if (pol?.entries) {
          setPolicyEntries((cur) => ({ ...cur, ...pol.entries }))
        }
      })
      .catch((err) => setError(err.message))
  }, [])

  const readOnly = !can('content:write')

  async function saveAnnouncement(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const items = itemsText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 4)
      await adminFetch('/api/admin/content/announcement', { method: 'PATCH', body: { enabled, items, status: annStatus } })
      notify('Announcement bar saved and synced.')
      refreshCatalog()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function saveFaqs(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await adminFetch('/api/admin/content/faq', { method: 'PATCH', body: { items: faqItems, status: faqStatus } })
      notify('FAQs saved and synced.')
      refreshCatalog()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function savePolicies(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await adminFetch('/api/admin/content/policies', { method: 'PATCH', body: { entries: policyEntries } })
      notify('Policy review statuses saved and synced.')
      refreshCatalog()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  function updateFaq(idx, patch) {
    setFaqItems((list) => list.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Site Content</h1>
          <p>Manage the storefront announcement bar, FAQ entries, and policy draft/published review states. Changes sync directly via SQLite.</p>
        </div>
      </div>

      <div className="adm-toolbar" role="tablist" aria-label="Site content sections">
        {[
          { id: 'announcement', label: 'Announcement Bar' },
          { id: 'faq', label: `FAQs (${faqItems.length})` },
          { id: 'policies', label: 'Policies (Draft / Published)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`adm-btn adm-btn--sm ${tab === t.id ? 'adm-btn--primary' : 'adm-btn--secondary'}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="adm-alert adm-alert--error">{error}</div>}

      {tab === 'announcement' && (
        <form className="adm-card" onSubmit={saveAnnouncement} style={{ display: 'grid', gap: 14, maxWidth: 720 }}>
          <h2 className="adm-card__title">Announcement Bar</h2>
          <label className="adm-checkbox">
            <input type="checkbox" checked={enabled} disabled={readOnly} onChange={(e) => setEnabled(e.target.checked)} />
            <span>Show announcement strip above header</span>
          </label>
          <label className="adm-field">
            <span>Notice lines (one per line, max 4)</span>
            <textarea className="adm-textarea" rows={4} disabled={readOnly} value={itemsText} onChange={(e) => setItemsText(e.target.value)} />
          </label>
          <label className="adm-field" style={{ maxWidth: 240 }}>
            <span>Publication status</span>
            <select className="adm-select" value={annStatus} disabled={readOnly} onChange={(e) => setAnnStatus(e.target.value)}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </label>
          {!readOnly && <div><button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save & sync'}</button></div>}
        </form>
      )}

      {tab === 'faq' && (
        <form className="adm-card" onSubmit={saveFaqs} style={{ display: 'grid', gap: 14 }}>
          <div className="adm-card__head" style={{ marginBottom: 0 }}>
            <h2 className="adm-card__title">FAQ Entries</h2>
            {!readOnly && (
              <button
                type="button"
                className="adm-btn adm-btn--secondary adm-btn--sm"
                onClick={() => setFaqItems((l) => [...l, { id: `faq-${Date.now()}`, category: 'Visiting the studio', question: '', answer: '' }])}
              >
                <Plus size={14} /> Add question
              </button>
            )}
          </div>
          <label className="adm-field" style={{ maxWidth: 240 }}>
            <span>FAQ publication status</span>
            <select className="adm-select" value={faqStatus} disabled={readOnly} onChange={(e) => setFaqStatus(e.target.value)}>
              <option value="published">Published</option>
              <option value="draft">Draft (uses safe default FAQs)</option>
            </select>
          </label>

          <div style={{ display: 'grid', gap: 12 }}>
            {faqItems.map((item, idx) => (
              <div key={item.id} className="adm-card" style={{ padding: 14, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <select className="adm-select" style={{ width: 'auto' }} disabled={readOnly} value={item.category} onChange={(e) => updateFaq(idx, { category: e.target.value })}>
                    {FAQ_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {!readOnly && (
                    <button type="button" className="adm-btn adm-btn--danger adm-btn--sm" onClick={() => setFaqItems((l) => l.filter((_, i) => i !== idx))}>
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                </div>
                <input className="adm-input" disabled={readOnly} placeholder="Question" value={item.question} onChange={(e) => updateFaq(idx, { question: e.target.value })} />
                <textarea className="adm-textarea" disabled={readOnly} placeholder="Honest answer grounded in verified studio policy" value={item.answer} onChange={(e) => updateFaq(idx, { answer: e.target.value })} />
              </div>
            ))}
          </div>

          {!readOnly && <div><button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save FAQs'}</button></div>}
        </form>
      )}

      {tab === 'policies' && (
        <form className="adm-card" onSubmit={savePolicies} style={{ display: 'grid', gap: 16, maxWidth: 820 }}>
          <div className="adm-alert adm-alert--info">
            Keep policies marked <strong>Draft</strong> until reviewed and approved by Prem Lehanga Studio and qualified legal counsel.
          </div>
          {POLICY_SLUGS.map(({ slug, label }) => {
            const entry = policyEntries[slug] || { status: 'draft', lastUpdated: '', intro: '' }
            return (
              <div key={slug} className="adm-card" style={{ padding: 16, display: 'grid', gap: 10 }}>
                <strong>{label} <small style={{ color: 'var(--palette-muted)' }}>/{slug}</small></strong>
                <div className="adm-form-grid">
                  <label className="adm-field">
                    <span>Review Status</span>
                    <select
                      className="adm-select"
                      disabled={readOnly}
                      value={entry.status}
                      onChange={(e) => setPolicyEntries((p) => ({ ...p, [slug]: { ...entry, status: e.target.value } }))}
                    >
                      <option value="draft">Draft (awaiting review)</option>
                      <option value="published">Published (approved)</option>
                    </select>
                  </label>
                  <label className="adm-field">
                    <span>Last Updated Date</span>
                    <input
                      className="adm-input"
                      type="date"
                      disabled={readOnly}
                      value={entry.lastUpdated || ''}
                      onChange={(e) => setPolicyEntries((p) => ({ ...p, [slug]: { ...entry, lastUpdated: e.target.value } }))}
                    />
                  </label>
                </div>
                <label className="adm-field">
                  <span>Optional Summary Override</span>
                  <textarea
                    className="adm-textarea"
                    rows={2}
                    disabled={readOnly}
                    placeholder="Leave blank to use default accurate technical summary"
                    value={entry.intro || ''}
                    onChange={(e) => setPolicyEntries((p) => ({ ...p, [slug]: { ...entry, intro: e.target.value } }))}
                  />
                </label>
              </div>
            )
          })}
          {!readOnly && <div><button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save policy statuses'}</button></div>}
        </form>
      )}
    </>
  )
}
