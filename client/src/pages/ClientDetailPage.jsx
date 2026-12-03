import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { calculerSolde, formatMAD, formatDateFr, initials, resteAPayer } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, StatCard, SuccessBox } from '../components/ui'
import { IconArrowLeft, IconBanknote, IconCheck, IconClock, IconCreditCard, IconPlus, IconReceipt } from '../components/icons'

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
        <Link to="/clients">
          <IconArrowLeft size={16} /> Retour aux clients
        </Link>
      </p>
      <h1 className="page-title">
        <span className="avatar avatar-lg">{initials(client.nom)}</span>
        {client.nom}
      </h1>
      <p className="muted">
        {client.telephone || '—'} · {client.adresse || '—'}
        {client.notes ? ` · ${client.notes}` : ''}
      </p>

      <div className="stats-grid">
        <StatCard label="Total dettes" value={formatMAD(client.total_dettes)} icon={IconReceipt} />
        <StatCard label="Total payé" value={formatMAD(client.total_paiements)} icon={IconBanknote} />
        <StatCard
          label="Solde (reste à payer)"
          value={formatMAD(solde)}
          accent={solde > 0 ? 'red' : 'green'}
          icon={IconCreditCard}
          hero={solde > 0}
        />
      </div>

      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {canWrite ? (
        <div className="dashboard-grid">
          <form className="card form-card" onSubmit={addDette}>
            <div className="section-head">
              <span className="icon-chip">
                <IconPlus size={19} />
              </span>
              <h2>Ajouter une dette</h2>
            </div>
            <Field label="Montant (MAD) *">
              <input type="number" min="0.01" step="0.01" value={dette.montant} onChange={(e) => setDette({ ...dette, montant: e.target.value })} required />
            </Field>
            <Field label="Motif">
              <input value={dette.motif} onChange={(e) => setDette({ ...dette, motif: e.target.value })} placeholder="Ex : achats du mois" />
            </Field>
            <Field label="Date">
              <input type="date" value={dette.date_dette} onChange={(e) => setDette({ ...dette, date_dette: e.target.value })} />
            </Field>
            <button type="submit" className="btn btn-primary">
              <IconCheck size={16} /> Enregistrer la dette
            </button>
          </form>

          <form className="card form-card" onSubmit={addPaiement}>
            <div className="section-head">
              <span className="icon-chip">
                <IconBanknote size={19} />
              </span>
              <h2>Enregistrer un paiement</h2>
            </div>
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
            <button type="submit" className="btn btn-primary">
              <IconCheck size={16} /> Enregistrer le paiement
            </button>
          </form>
        </div>
      ) : (
        <p>
          <Badge tone="info">Lecture seule — vous ne pouvez pas ajouter de dette ni de paiement.</Badge>
        </p>
      )}

      <section className="card">
        <div className="section-head">
          <span className="icon-chip">
            <IconClock size={19} />
          </span>
          <h2>Historique (dettes et paiements)</h2>
        </div>
        {mouvements.length === 0 ? (
          <EmptyState icon={IconClock}>Aucun mouvement pour ce client.</EmptyState>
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
