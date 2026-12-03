import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { calculerSolde, formatMAD, formatDateFr, resteAPayer } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, StatCard, SuccessBox } from '../components/ui'
import { IconBanknote, IconCheck, IconCreditCard, IconEdit, IconPlus, IconReceipt, IconTrash, IconTruck } from '../components/icons'

export default function FournisseursPage() {
  const { canWrite, canDelete, isLecteur } = useAuth()
  const [items, setItems] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ nom: '', telephone: '', adresse: '', notes: '' })
  const [dette, setDette] = useState({ montant: '', motif: '', date_dette: '' })
  const [paiement, setPaiement] = useState({ montant: '', methode: 'especes', date_paiement: '' })

  const load = () => {
    setLoading(true)
    api
      .fournisseurs()
      .then((d) => setItems(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const openDetail = async (f) => {
    try {
      const d = await api.fournisseur(f.id)
      setSelected(d.fournisseur || d)
    } catch (err) {
      setError(err.message)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      if (editing) {
        await api.updateFournisseur(editing.id, form)
        setSuccess('Fournisseur modifié.')
      } else {
        await api.createFournisseur(form)
        setSuccess('Fournisseur ajouté.')
      }
      setForm({ nom: '', telephone: '', adresse: '', notes: '' })
      setEditing(null)
      setShowForm(false)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (f) => {
    if (!window.confirm(`Supprimer le fournisseur « ${f.nom} » ?`)) return
    try {
      await api.deleteFournisseur(f.id)
      setSelected(null)
      setSuccess('Fournisseur supprimé.')
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const addDette = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.addDetteFournisseur(selected.id, { ...dette, montant: Number(dette.montant) })
      setDette({ montant: '', motif: '', date_dette: '' })
      setSuccess('Dette fournisseur enregistrée.')
      openDetail(selected)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const addPaiement = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.addPaiementFournisseur(selected.id, { ...paiement, montant: Number(paiement.montant) })
      setPaiement({ montant: '', methode: 'especes', date_paiement: '' })
      setSuccess('Paiement fournisseur enregistré.')
      openDetail(selected)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const soldeSel = selected
    ? Number(selected.solde ?? calculerSolde(selected.total_dettes, selected.total_paiements))
    : 0

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">
          <span className="icon-chip">
            <IconTruck size={20} />
          </span>
          Fournisseurs
        </h1>
        {canWrite ? (
          <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setForm({ nom: '', telephone: '', adresse: '', notes: '' }); setShowForm((s) => !s) }}>
            <IconPlus size={16} /> Nouveau fournisseur
          </button>
        ) : null}
      </div>
      {isLecteur ? <p><Badge tone="info">Lecture seule</Badge></p> : null}
      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {showForm && canWrite ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>{editing ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}</h2>
          <div className="form-grid">
            <Field label="Nom *">
              <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
            </Field>
            <Field label="Téléphone">
              <input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            </Field>
            <Field label="Adresse">
              <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} />
            </Field>
            <Field label="Notes">
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
          <button type="submit" className="btn btn-primary">
            <IconCheck size={16} /> Enregistrer
          </button>
        </form>
      ) : null}

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState icon={IconTruck}>Aucun fournisseur.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Téléphone</th>
                <th>Solde dû</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((f) => (
                <tr key={f.id}>
                  <td>{f.nom}</td>
                  <td>{f.telephone || '—'}</td>
                  <td className={Number(f.solde) > 0 ? 'text-danger strong' : ''}>{formatMAD(f.solde)}</td>
                  <td className="row-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openDetail(f)}>
                      Détails
                    </button>
                    {canWrite ? (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditing(f); setForm({ nom: f.nom, telephone: f.telephone || '', adresse: f.adresse || '', notes: f.notes || '' }); setShowForm(true) }}>
                        <IconEdit size={15} /> Modifier
                      </button>
                    ) : null}
                    {canDelete ? (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(f)}>
                        <IconTrash size={15} /> Supprimer
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected ? (
        <section className="card">
          <h2>{selected.nom}</h2>
          <p className="muted">
            {selected.telephone || '—'} · {selected.adresse || '—'}
          </p>
          <div className="stats-grid">
            <StatCard label="Total dettes" value={formatMAD(selected.total_dettes)} icon={IconReceipt} />
            <StatCard label="Total payé" value={formatMAD(selected.total_paiements)} icon={IconBanknote} />
            <StatCard
              label="Solde dû au fournisseur"
              value={formatMAD(soldeSel)}
              accent={soldeSel > 0 ? 'red' : 'green'}
              icon={IconCreditCard}
              hero={soldeSel > 0}
            />
          </div>

          {canWrite ? (
            <div className="dashboard-grid">
              <form className="form-card" onSubmit={addDette}>
                <div className="section-head">
                  <span className="icon-chip">
                    <IconPlus size={19} />
                  </span>
                  <h3>Ajouter une dette</h3>
                </div>
                <Field label="Montant (MAD) *">
                  <input type="number" min="0.01" step="0.01" value={dette.montant} onChange={(e) => setDette({ ...dette, montant: e.target.value })} required />
                </Field>
                <Field label="Motif">
                  <input value={dette.motif} onChange={(e) => setDette({ ...dette, motif: e.target.value })} />
                </Field>
                <Field label="Date">
                  <input type="date" value={dette.date_dette} onChange={(e) => setDette({ ...dette, date_dette: e.target.value })} />
                </Field>
                <button type="submit" className="btn btn-primary">
                  <IconCheck size={16} /> Enregistrer la dette
                </button>
              </form>
              <form className="form-card" onSubmit={addPaiement}>
                <div className="section-head">
                  <span className="icon-chip">
                    <IconBanknote size={19} />
                  </span>
                  <h3>Enregistrer un paiement</h3>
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
                {paiement.montant ? (
                  <p className="muted">
                    Reste à payer après ce paiement : <strong>{formatMAD(resteAPayer(soldeSel, paiement.montant))}</strong>
                  </p>
                ) : null}
                <button type="submit" className="btn btn-primary">
                  <IconCheck size={16} /> Enregistrer le paiement
                </button>
              </form>
            </div>
          ) : null}

          {(selected.mouvements || []).length > 0 ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Motif</th>
                    <th>Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.mouvements.map((m, i) => (
                    <tr key={m.id || i}>
                      <td>{formatDateFr(m.date_dette || m.date_paiement || m.date || m.created_at)}</td>
                      <td>{m.type === 'paiement' ? <Badge tone="success">Paiement</Badge> : <Badge tone="danger">Dette</Badge>}</td>
                      <td>{m.motif || m.note || '—'}</td>
                      <td>{formatMAD(m.montant)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
