import { formatMAD } from '../lib/utils'
import { IconCheckCircle, IconX } from './icons'

export function StatCard({ label, value, sub, accent, icon: Icon, hero }) {
  return (
    <div className={`stat-card ${accent ? 'accent-' + accent : ''} ${hero ? 'stat-hero' : ''}`}>
      <div className="stat-head">
        <div className="stat-label">{label}</div>
        {Icon ? (
          <span className="icon-chip">
            <Icon size={19} />
          </span>
        ) : null}
      </div>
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

export function EmptyState({ children, icon: Icon }) {
  return (
    <div className="empty-state">
      {Icon ? (
        <span className="empty-illustration">
          <Icon size={32} />
        </span>
      ) : null}
      <span>{children}</span>
    </div>
  )
}

export function ErrorBox({ error, onClose }) {
  if (!error) return null
  return (
    <div className="error-box" role="alert">
      <span>{error}</span>
      {onClose ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fermer">
          <IconX size={16} />
        </button>
      ) : null}
    </div>
  )
}

export function SuccessBox({ message }) {
  if (!message) return null
  return (
    <div className="success-box" role="status">
      <IconCheckCircle size={16} /> {message}
    </div>
  )
}

export function Spinner() {
  return (
    <div className="spinner">
      <span className="spinner-ring" aria-hidden="true" />
      Chargement…
    </div>
  )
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
