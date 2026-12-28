import { useEffect } from 'react'

export function PageHeader({ eyebrow = 'PLATFORM MANAGEMENT', title, description, action, status }) {
  return (
    <div className="sa-page-heading">
      <div>
        <p className="sa-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="sa-page-heading-actions">
        {status && <span className="sa-status">{status}</span>}
        {action}
      </div>
    </div>
  )
}

export function StatCard({ label, value, note, live = false }) {
  return (
    <article className="sa-metric-card">
      <div className="sa-metric-card-label">
        <p>{label}</p>
        {live && <span className="sa-live-dot">Live</span>}
      </div>
      <h2>{value}</h2>
      <span>{note}</span>
    </article>
  )
}

export function StatusBadge({ value }) {
  const normalized = String(value || 'Draft').toLowerCase().replaceAll(' ', '-')
  return <span className={`sa-status-badge sa-status-badge--${normalized}`}>{value}</span>
}

export function Modal({ open, title, eyebrow = 'NEXORA ADMIN', onClose, children, size = 'regular' }) {
  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="sa-modal-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className={`sa-org-modal ${size === 'wide' ? 'sa-org-modal--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sa-org-modal-header">
          <div>
            <p className="sa-eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="sa-modal-close" onClick={onClose} aria-label="Close modal">×</button>
        </div>
        {children}
      </section>
    </div>
  )
}

export function ConfirmationModal({ open, title, message, confirmLabel = 'Delete', onConfirm, onClose, loading = false }) {
  return (
    <Modal open={open} title={title} eyebrow="PLEASE CONFIRM" onClose={onClose}>
      <div className="sa-confirmation-content">
        <p>{message}</p>
        <div className="sa-org-modal-actions">
          <button type="button" className="sa-modal-cancel" onClick={onClose} disabled={loading}>Cancel</button>
          <button type="button" className="sa-danger-button" onClick={onConfirm} disabled={loading}>
            {loading ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function EmptyState({ title = 'No records found', description = 'Try changing your search or filters.' }) {
  return (
    <div className="sa-empty-state">
      <div className="sa-empty-icon">◇</div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  )
}

export function Toast({ message, tone = 'success', onClose }) {
  useEffect(() => {
    if (!message) return undefined
    const timeout = window.setTimeout(onClose, 3500)
    return () => window.clearTimeout(timeout)
  }, [message, onClose])

  if (!message) return null
  return (
    <div className={`sa-toast sa-toast--${tone}`} role="status">
      <span>{tone === 'success' ? '✓' : '!'}</span>
      <p>{message}</p>
      <button type="button" onClick={onClose} aria-label="Dismiss notification">×</button>
    </div>
  )
}
