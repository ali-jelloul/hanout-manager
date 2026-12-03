import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { roleLabel } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, SuccessBox } from '../components/ui'
import { IconCheck, IconPlus, IconTrash, IconUsers, IconX } from '../components/icons'
import { initials } from '../lib/utils'

export default function EquipePage() {
  const { user } = useAuth()
  const [membres, setMembres] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ name: '', email: '', role: 'vendeur', password: '', password_confirmation: '' })
  const [showForm, setShowForm] = useState(false)

  const load = () => {
    setLoading(true)
    api
      .equipe()
      .then((d) => setMembres(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const admins = membres.filter((m) => m.role === 'admin')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.password_confirmation) {
      setError('Les deux mots de passe ne correspondent pas.')
      return
    }
    try {
      await api.addMembre(form)
      setForm({ name: '', email: '', role: 'vendeur', password: '', password_confirmation: '' })
      setShowForm(false)
      setSuccess('Membre ajouté à l’équipe.')
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const changeRole = async (m, role) => {
    if (m.role === 'admin' && role !== 'admin' && admins.length <= 1) {
      setError('Impossible : il doit rester au moins un administrateur.')
      return
    }
    try {
      await api.updateMembre(m.id, { role })
      setSuccess(`Rôle de ${m.name} changé en « ${roleLabel(role)} ».`)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (m) => {
    if (m.role === 'admin' && admins.length <= 1) {
      setError('Impossible de supprimer le dernier administrateur.')
      return
    }
    if (m.id === user?.id) {
      setError('Vous ne pouvez pas supprimer votre propre compte.')
      return
    }
    if (!window.confirm(`Supprimer ${m.name} de l’équipe ?`)) return
    try {
      await api.deleteMembre(m.id)
      setSuccess('Membre supprimé.')
      load()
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
          Équipe
        </h1>
        <button type="button" className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? (
            <>
              <IconX size={16} /> Annuler
            </>
          ) : (
            <>
              <IconPlus size={16} /> Ajouter un membre
            </>
          )}
        </button>
      </div>
      <p className="muted">
        Seuls les administrateurs voient cette page. Les vendeurs travaillent au quotidien sans
        accès aux paramètres ; les lecteurs ne peuvent que consulter.
      </p>
      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {showForm ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>Nouveau membre</h2>
          <div className="form-grid">
            <Field label="Nom complet *">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Email *">
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </Field>
            <Field label="Rôle *">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="vendeur">Vendeur</option>
                <option value="lecteur">Lecteur</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <Field label="Mot de passe *">
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="new-password" />
            </Field>
            <Field label="Confirmer le mot de passe *">
              <input type="password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} required autoComplete="new-password" />
            </Field>
          </div>
          <button type="submit" className="btn btn-primary">
            <IconCheck size={16} /> Ajouter
          </button>
        </form>
      ) : null}

      {loading ? (
        <Spinner />
      ) : membres.length === 0 ? (
        <EmptyState icon={IconUsers}>Aucun membre.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Rôle</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {membres.map((m) => (
                <tr key={m.id}>
                  <td>
                    <span className="list-row-label">
                      <span className="avatar avatar-sm">{initials(m.name)}</span>
                      {m.name}
                      {m.id === user?.id ? <span className="muted"> (vous)</span> : null}
                    </span>
                  </td>
                  <td>{m.email}</td>
                  <td>
                    <span className={`role-badge role-${m.role}`}>{roleLabel(m.role)}</span>
                  </td>
                  <td className="row-actions">
                    <select
                      value={m.role}
                      onChange={(e) => changeRole(m, e.target.value)}
                      aria-label={`Rôle de ${m.name}`}
                      className="filter-select"
                    >
                      <option value="admin">Admin</option>
                      <option value="vendeur">Vendeur</option>
                      <option value="lecteur">Lecteur</option>
                    </select>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(m)}>
                      <IconTrash size={15} /> Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">
        Protection : le dernier administrateur ne peut ni être rétrogradé ni supprimé.
      </p>
    </div>
  )
}
