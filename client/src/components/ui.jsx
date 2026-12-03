import { formatMAD } from '../lib/utils'

export function StatCard({ label, value, sub, accent }) {
  return (
    <div className={`stat-card ${accent ? 'accent-' + accent : ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub ? <div className="stat-sub">{sub}</div> : null}
    </div>
  )
}

export function Money({ value, className }) {
  return <span className={className}>{formatMAD(value)}</span>
}

export function Badge({ children, tone }) {
  return <span className={`badge badge-${tone || 'default'}`}>{children}</span>
}

export function EmptyState({ children }) {
  return <div className="empty-state">{children}</div>
}

export function ErrorBox({ error, onClose }) {
  if (!error) return null
  return (
    <div className="error-box" role="alert">
      <span>{error}</span>
      {onClose ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          ✕
        </button>
      ) : null}
    </div>
  )
}

export function SuccessBox({ message }) {
  if (!message) return null
  return (
    <div className="success-box" role="status">
      {message}
    </div>
  )
}

export function Spinner() {
  return <div className="spinner">Chargement…</div>
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}
