import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { estEnRetard, formatMAD, formatDateFr, joursDepuis } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Spinner } from '../components/ui'

export default function RelancesPage() {
  const [relances, setRelances] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .relances()
      .then((d) => setRelances(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="page-title">Relances</h1>
      <p className="muted">
        Clients avec un solde impayé, classés par dette la plus ancienne. Envoyez-leur un rappel
        par WhatsApp.
      </p>
      {loading ? <Spinner /> : null}
      <ErrorBox error={error} />
      {!loading && relances.length === 0 ? (
        <EmptyState>Aucune relance à faire — tous les clients sont à jour. 🎉</EmptyState>
      ) : null}

      <div className="relance-list">
        {relances.map((r) => {
          const enRetard = estEnRetard(r.plus_dette)
          const jours = joursDepuis(r.plus_dette)
          return (
            <article key={r.id} className="card relance-card">
              <div className="relance-head">
                <div>
                  <Link to={`/clients/${r.id}`} className="relance-name">
                    {r.nom}
                  </Link>
                  <div className="muted">{r.telephone || '—'}</div>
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
              {r.lien_whatsapp ? (
                <a
                  className="btn btn-whatsapp"
                  href={r.lien_whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  💬 Envoyer par WhatsApp
                </a>
              ) : (
                <span className="muted">Pas de numéro WhatsApp disponible.</span>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
