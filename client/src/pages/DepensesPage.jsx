import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { CATEGORIES_DEPENSE, formatMAD, formatDateFr } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, StatCard, SuccessBox } from '../components/ui'
import { IconCheck, IconEdit, IconPlus, IconTrash, IconWallet } from '../components/icons'

const empty = { libelle: '', categorie: 'autre', montant: '', date_depense: '', note: '' }

export default function DepensesPage() {
  const { canWrite, canDelete, isLecteur } = useAuth()
  const [depenses, setDepenses] = useState([])
  const [totaux, setTotaux] = useState(null)
  const [categorie, setCategorie] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)

  const load = (cat) => {
    setLoading(true)
    api
      .depenses(cat ? { categorie: cat } : {})
      .then((d) => setDepenses(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
    api.totauxDepenses().then(setTotaux).catch(() => {})
  }

  useEffect(() => {
    load('')
  }, [])

  useEffect(() => {
    load(categorie)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categorie])

  const openEdit = (d) => {
    setEditing(d)
    setForm({
      libelle: d.libelle,
      categorie: d.categorie,
      montant: d.montant,
      date_depense: (d.date_depense || '').slice(0, 10),
      note: d.note || '',
    })
    setShowForm(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const payload = { ...form, montant: Number(form.montant) }
    try {
      if (editing) {
        await api.updateDepense(editing.id, payload)
        setSuccess('Dépense modifiée.')
      } else {
        await api.createDepense(payload)
        setSuccess('Dépense ajoutée.')
      }
      setForm(empty)
      setEditing(null)
      setShowForm(false)
      load(categorie)
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (d) => {
    if (!window.confirm(`Supprimer la dépense « ${d.libelle} » ?`)) return
    try {
      await api.deleteDepense(d.id)
      setSuccess('Dépense supprimée.')
      load(categorie)
    } catch (err) {
      setError(err.message)
    }
  }

  const totauxParCat = totaux?.par_categorie || totaux?.totaux || totaux?.categories || {}

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">
          <span className="icon-chip">
            <IconWallet size={20} />
          </span>
          Dépenses
        </h1>
        {canWrite ? (
          <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setForm(empty); setShowForm((s) => !s) }}>
            <IconPlus size={16} /> Nouvelle dépense
          </button>
        ) : null}
      </div>
      {isLecteur ? <p><Badge tone="info">Lecture seule</Badge></p> : null}
      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {totaux ? (
        <div className="stats-grid">
          <StatCard
            label="Total du mois"
            value={formatMAD(totaux.total_mois ?? totaux.total ?? 0)}
            accent="orange"
            icon={IconWallet}
          />
          {CATEGORIES_DEPENSE.map((c) => (
            <StatCard key={c.value} label={c.label} value={formatMAD(totauxParCat[c.value] ?? 0)} />
          ))}
        </div>
      ) : null}

      {showForm && canWrite ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>{editing ? 'Modifier la dépense' : 'Nouvelle dépense'}</h2>
          <div className="form-grid">
            <Field label="Libellé *">
              <input value={form.libelle} onChange={(e) => setForm({ ...form, libelle: e.target.value })} required placeholder="Ex : loyer du mois" />
            </Field>
            <Field label="Catégorie *">
              <select value={form.categorie} onChange={(e) => setForm({ ...form, categorie: e.target.value })}>
                {CATEGORIES_DEPENSE.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Montant (MAD) *">
              <input type="number" min="0.01" step="0.01" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} required />
            </Field>
            <Field label="Date *">
              <input type="date" value={form.date_depense} onChange={(e) => setForm({ ...form, date_depense: e.target.value })} required />
            </Field>
            <Field label="Note">
              <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </Field>
          </div>
          <button type="submit" className="btn btn-primary">
            <IconCheck size={16} /> Enregistrer
          </button>
        </form>
      ) : null}

      <div className="toolbar">
        <select value={categorie} onChange={(e) => setCategorie(e.target.value)} className="filter-select">
          <option value="">Toutes catégories</option>
          {CATEGORIES_DEPENSE.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : depenses.length === 0 ? (
        <EmptyState icon={IconWallet}>Aucune dépense.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Libellé</th>
                <th>Catégorie</th>
                <th>Montant</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {depenses.map((d) => (
                <tr key={d.id}>
                  <td>{formatDateFr(d.date_depense)}</td>
                  <td>
                    {d.libelle}
                    {d.note ? <div className="muted">{d.note}</div> : null}
                  </td>
                  <td>{CATEGORIES_DEPENSE.find((c) => c.value === d.categorie)?.label || d.categorie}</td>
                  <td>{formatMAD(d.montant)}</td>
                  <td className="row-actions">
                    {canWrite ? (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(d)}>
                        <IconEdit size={15} /> Modifier
                      </button>
                    ) : null}
                    {canDelete ? (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(d)}>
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
    </div>
  )
}
