import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatMAD } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, SuccessBox } from '../components/ui'
import { IconCheck, IconPlus, IconSearch, IconTrash, IconUsers, IconX } from '../components/icons'

export default function ClientsPage() {
  const { canWrite, canDelete, isLecteur } = useAuth()
  const [clients, setClients] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ nom: '', telephone: '', adresse: '', notes: '' })

  const load = (q) => {
    setLoading(true)
    api
      .clients(q)
      .then((d) => setClients(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load('')
  }, [])

  useEffect(() => {
    const t = setTimeout(() => load(search), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.createClient(form)
      setForm({ nom: '', telephone: '', adresse: '', notes: '' })
      setShowForm(false)
      setSuccess('Client ajouté.')
      load(search)
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (id, nom) => {
    if (!window.confirm(`Supprimer le client « ${nom} » ?`)) return
    try {
      await api.deleteClient(id)
      setSuccess('Client supprimé.')
      load(search)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">
          <span className="icon-chip">
            <IconUsers size={20} />
          </span>
          Clients
        </h1>
        {canWrite ? (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
            {showForm ? (
              <>
                <IconX size={16} /> Annuler
              </>
            ) : (
              <>
                <IconPlus size={16} /> Nouveau client
              </>
            )}
          </button>
        ) : null}
      </div>
      {isLecteur ? <p><Badge tone="info">Lecture seule</Badge></p> : null}
      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {showForm && canWrite ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>Nouveau client</h2>
          <div className="form-grid">
            <Field label="Nom *">
              <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
            </Field>
            <Field label="Téléphone">
              <input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} placeholder="06 XX XX XX XX" />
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

      <div className="toolbar">
        <div className="search-wrap">
          <IconSearch size={18} />
          <input
            type="search"
            placeholder="Rechercher un client…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : clients.length === 0 ? (
        <EmptyState icon={IconUsers}>Aucun client trouvé.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Téléphone</th>
                <th>Dettes</th>
                <th>Payé</th>
                <th>Solde</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link to={`/clients/${c.id}`}>{c.nom}</Link>
                  </td>
                  <td>{c.telephone || '—'}</td>
                  <td>{formatMAD(c.total_dettes)}</td>
                  <td>{formatMAD(c.total_paiements)}</td>
                  <td className={Number(c.solde) > 0 ? 'text-danger strong' : 'text-success'}>
                    {formatMAD(c.solde)}
                  </td>
                  <td className="row-actions">
                    <Link className="btn btn-ghost btn-sm" to={`/clients/${c.id}`}>
                      Détails
                    </Link>
                    {canDelete ? (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(c.id, c.nom)}>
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
