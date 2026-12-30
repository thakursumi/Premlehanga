import { useEffect, useState } from 'react'
import { Copy, Trash2, Upload } from 'lucide-react'
import { adminFetch } from '../adminApi'
import { useAdmin } from '../AdminContext'
import { EmptyState } from '../components/AdminPrimitives'

export default function MediaPage() {
  const { can, notify } = useAdmin()
  const [assets, setAssets] = useState([])
  const [altText, setAltText] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    try {
      const res = await adminFetch('/api/admin/media')
      setAssets(res.media || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => { load() }, [])

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      notify('File exceeds 5 MiB limit.', 'error')
      return
    }
    setUploading(true)
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      await adminFetch('/api/admin/media', {
        method: 'POST',
        body: { dataBase64: dataUrl, altText: altText.trim() || file.name },
      })
      setAltText('')
      notify('Image uploaded and verified (magic-byte check passed).')
      load()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(id) {
    try {
      await adminFetch(`/api/admin/media/${id}`, { method: 'DELETE' })
      notify('Media asset deleted.')
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Media Library</h1>
          <p>Server-validated JPEG, PNG, GIF, and WebP uploads (max 5 MiB, magic-byte verified). Local storage requires object storage (S3/R2) for serverless production.</p>
        </div>
      </div>

      {can('media:write') && (
        <section className="adm-card" style={{ display: 'grid', gap: 12 }}>
          <div className="adm-toolbar">
            <input
              className="adm-input"
              style={{ flex: '1 1 240px' }}
              placeholder="Alt text description before uploading"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
            />
            <label className="adm-btn adm-btn--primary" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
              <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload image'}
              <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden onChange={handleFileChange} disabled={uploading} />
            </label>
          </div>
          <div className="adm-alert adm-alert--info">
            Note: On Vercel serverless, files saved to local disk are ephemeral. Connect S3/Cloudflare R2 before production uploads.
          </div>
        </section>
      )}

      {error && <div className="adm-alert adm-alert--error">{error}</div>}

      <section className="adm-card">
        {assets.length === 0 ? (
          <EmptyState title="No uploaded media assets yet" description="Uploaded images are stored safely under UUID filenames and blocked from deletion while referenced by a product or collection." />
        ) : (
          <div className="adm-media-grid">
            {assets.map((m) => (
              <div key={m.id} className="adm-media-card">
                <img src={m.url} alt={m.alt_text || m.filename} />
                <div className="adm-media-card__body">
                  <strong style={{ wordBreak: 'break-word' }}>{m.alt_text || m.filename}</strong>
                  <span style={{ color: 'var(--palette-muted)' }}>{m.mime_type} · {(m.size_bytes / 1024).toFixed(1)} KB</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn--secondary adm-btn--sm"
                      onClick={() => { navigator.clipboard?.writeText(m.url); notify('Copied asset URL.') }}
                    >
                      <Copy size={12} /> URL
                    </button>
                    {can('media:write') && (
                      <button type="button" className="adm-btn adm-btn--danger adm-btn--sm" onClick={() => handleDelete(m.id)} aria-label="Delete asset">
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
