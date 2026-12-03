import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { estEnRetard, formatMAD, formatDateFr, joursDepuis } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Spinner } from '../components/ui'
import { IconBell, IconCheck, IconCheckCircle, IconCopy, IconMessageCircle, IconPhone } from '../components/icons'

export default function RelancesPage() {
  const [relances, setRelances] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  useEffect(() => {
    api
      .relances()
      .then((d) => setRelances(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const copyMessage = async (r) => {
    try {
      await navigator.clipboard.writeText(r.message_relance)
      setCopiedId(r.id)
      setTimeout(() => setCopiedId((id) => (id === r.id ? null : id)), 2000)
    } catch {
      // Presse-papiers indisponible : on ne fait rien.
    }
  }

  return (
    <div>
      <h1 className="page-title">
        <span className="icon-chip">
          <IconBell size={20} />
        </span>
        Relances
      </h1>
      <p className="muted">
        Clients avec un solde impayé, classés par dette la plus ancienne. Envoyez-leur un rappel
        par WhatsApp.
      </p>
      {loading ? <Spinner /> : null}
      <ErrorBox error={error} />
      {!loading && relances.length === 0 ? (
        <EmptyState icon={IconCheckCircle}>Aucune relance à faire — tous les clients sont à jour.</EmptyState>
      ) : null}

      <div className="relance-list">
        {relances.map((r) => {
          const enRetard = estEnRetard(r.plus_dette)
          const jours = joursDepuis(r.plus_dette)
          const copied = copiedId === r.id
          return (
            <article key={r.id} className="card relance-card">
              <div className="relance-head">
                <div>
                  <Link to={`/clients/${r.id}`} className="relance-name">
                    {r.nom}
                  </Link>
                  <div className="muted">
                    <IconPhone size={14} /> {r.telephone || '—'}
                  </div>
                </div>
                <div className="relance-solde">
                  <div className="stat-label">Solde dû</div>
                  <strong className="text-danger">{formatMAD(r.solde)}</strong>
                </div>
              </div>
              <p className="muted">
                Plus ancienne dette : {formatDateFr(r.plus_dette)}
                {jours !== null ? ` (il y a ${jours} jour${jours > 1 ? 's' : ''})` : ''}
                {enRetard ? (
                  <>
                    {' '}
                    <Badge tone="danger">En retard (+30 jours)</Badge>
                  </>
                ) : null}
              </p>
              <blockquote className="relance-message">{r.message_relance}</blockquote>
              <div className="relance-actions">
                {r.lien_whatsapp ? (
                  <a
                    className="btn btn-whatsapp"
                    href={r.lien_whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <IconMessageCircle size={17} /> <span>Envoyer par WhatsApp</span>
                  </a>
                ) : (
                  <span className="muted">Pas de numéro WhatsApp disponible.</span>
                )}
                <button type="button" className="btn btn-ghost" onClick={() => copyMessage(r)}>
                  {copied ? <IconCheck size={17} /> : <IconCopy size={17} />}
                  {copied ? 'Copié !' : 'Copier le message'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
