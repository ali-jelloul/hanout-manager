import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { calculerSolde, formatMAD, formatDateFr, resteAPayer } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, SuccessBox } from '../components/ui'

export default function ClientDetailPage() {
  const { id } = useParams()
  const { canWrite, canDelete } = useAuth()
  const [client, setClient] = useState(null)
  const [mouvements, setMouvements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [dette, setDette] = useState({ montant: '', motif: '', date_dette: '' })
  const [paiement, setPaiement] = useState({ montant: '', methode: 'especes', date_paiement: '', note: '' })

  const load = () => {
    setLoading(true)
    api
      .client(id)
      .then((d) => {
        const c = d.client || d
        setClient(c)
        setMouvements(d.mouvements || c.mouvements || [])
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [id])

  if (loading) return <Spinner />
  if (error) return <ErrorBox error={error} />
  if (!client) return <EmptyState>Client introuvable.</EmptyState>

  const solde = Number(client.solde ?? calculerSolde(client.total_dettes, client.total_paiements))

  const addDette = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.addDette(id, { ...dette, montant: Number(dette.montant) })
      setDette({ montant: '', motif: '', date_dette: '' })
      setSuccess('Dette enregistrée.')
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const addPaiement = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.addPaiement(id, { ...paiement, montant: Number(paiement.montant) })
      setPaiement({ montant: '', methode: 'especes', date_paiement: '', note: '' })
      setSuccess('Paiement enregistré.')
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const reste = resteAPayer(solde, paiement.montant)

  return (
    <div>
      <p>
        <Link to="/clients">← Retour aux clients</Link>
      </p>
      <h1 className="page-title">{client.nom}</h1>
      <p className="muted">
        {client.telephone || '—'} · {client.adresse || '—'}
        {client.notes ? ` · ${client.notes}` : ''}
      </p>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total dettes</div>
          <div className="stat-value">{formatMAD(client.total_dettes)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total payé</div>
          <div className="stat-value">{formatMAD(client.total_paiements)}</div>
        </div>
        <div className={`stat-card ${solde > 0 ? 'accent-red' : 'accent-green'}`}>
          <div className="stat-label">Solde (reste à payer)</div>
          <div className="stat-value">{formatMAD(solde)}</div>
        </div>
      </div>

      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {canWrite ? (
        <div className="dashboard-grid">
          <form className="card form-card" onSubmit={addDette}>
            <h2>➕ Ajouter une dette</h2>
            <Field label="Montant (MAD) *">
              <input type="number" min="0.01" step="0.01" value={dette.montant} onChange={(e) => setDette({ ...dette, montant: e.target.value })} required />
            </Field>
            <Field label="Motif">
              <input value={dette.motif} onChange={(e) => setDette({ ...dette, motif: e.target.value })} placeholder="Ex : achats du mois" />
            </Field>
            <Field label="Date">
              <input type="date" value={dette.date_dette} onChange={(e) => setDette({ ...dette, date_dette: e.target.value })} />
            </Field>
            <button type="submit" className="btn btn-primary">Enregistrer la dette</button>
          </form>

          <form className="card form-card" onSubmit={addPaiement}>
            <h2>💰 Enregistrer un paiement</h2>
            <Field label="Montant (MAD) *">
              <input type="number" min="0.01" step="0.01" value={paiement.montant} onChange={(e) => setPaiement({ ...paiement, montant: e.target.value })} required />
            </Field>
            <Field label="Méthode">
              <select value={paiement.methode} onChange={(e) => setPaiement({ ...paiement, methode: e.target.value })}>
                <option value="especes">Espèces</option>
                <option value="virement">Virement</option>
              </select>
            </Field>
            <Field label="Date">
              <input type="date" value={paiement.date_paiement} onChange={(e) => setPaiement({ ...paiement, date_paiement: e.target.value })} />
            </Field>
            <Field label="Note">
              <input value={paiement.note} onChange={(e) => setPaiement({ ...paiement, note: e.target.value })} />
            </Field>
            {paiement.montant ? (
              <p className="muted">
                Reste à payer après ce paiement : <strong>{formatMAD(reste)}</strong>
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary">Enregistrer le paiement</button>
          </form>
        </div>
      ) : (
        <p>
          <Badge tone="info">Lecture seule — vous ne pouvez pas ajouter de dette ni de paiement.</Badge>
        </p>
      )}

      <section className="card">
        <h2>Historique (dettes et paiements)</h2>
        {mouvements.length === 0 ? (
          <EmptyState>Aucun mouvement pour ce client.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Motif / Note</th>
                  <th>Montant</th>
                </tr>
              </thead>
              <tbody>
                {mouvements.map((m, i) => (
                  <tr key={m.id || i}>
                    <td>{formatDateFr(m.date_dette || m.date_paiement || m.date || m.created_at)}</td>
                    <td>
                      {m.type === 'dette' || m.montant_dette ? (
                        <Badge tone="danger">Dette</Badge>
                      ) : (
                        <Badge tone="success">Paiement</Badge>
                      )}
                    </td>
                    <td>{m.motif || m.note || '—'}</td>
                    <td className={m.type === 'paiement' ? 'text-success' : 'text-danger'}>
                      {formatMAD(m.montant)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
