import { X } from 'lucide-react'

function toBadgeSlug(status) {
  return String(status || 'unknown').toLowerCase().replace(/\s+/g, '-')
}

export function StatusBadge({ status }) {
  return <span className={`adm-badge adm-badge--${toBadgeSlug(status)}`}>{status}</span>
}

export function KpiCard({ label, value, note }) {
  return (
    <div className="adm-kpi">
      <span className="adm-kpi__label">{label}</span>
      <strong className="adm-kpi__value">{value}</strong>
      {note && <span className="adm-kpi__note">{note}</span>}
    </div>
  )
}

export function BarChart({ items, emptyText = 'No recorded entries yet.' }) {
  if (!items || items.length === 0 || items.every((i) => !i.count)) {
    return <p className="adm-empty" style={{ padding: '18px 8px' }}>{emptyText}</p>
  }
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <div className="adm-bar-chart" role="list">
      {items.map((item) => (
        <div key={item.label} className="adm-bar-row" role="listitem">
          <span title={item.label} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {item.label}
          </span>
          <div className="adm-bar-track" aria-hidden="true">
            <div className="adm-bar-fill" style={{ width: item.count > 0 ? `${Math.max(4, Math.round((item.count / max) * 100))}%` : '0%' }} />
          </div>
          <strong style={{ textAlign: 'right' }}>{item.count}</strong>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="adm-empty">
      <strong style={{ color: 'var(--palette-burgundy)', fontSize: 15 }}>{title}</strong>
      {description && <span style={{ maxWidth: 420, fontSize: 13 }}>{description}</span>}
      {action}
    </div>
  )
}

export function Drawer({ title, subtitle, onClose, children }) {
  return (
    <div className="adm-overlay" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="adm-drawer">
        <div className="adm-drawer__head">
          <div>
            <h2>{title}</h2>
            {subtitle && <small style={{ color: 'var(--palette-muted)' }}>{subtitle}</small>}
          </div>
          <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={onClose} aria-label="Close panel">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="adm-overlay adm-overlay--center" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="adm-modal">
        <div className="adm-drawer__head">
          <h2>{title}</h2>
          <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={onClose} aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
