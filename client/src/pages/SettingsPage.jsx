import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { ErrorBox, Field, Spinner, SuccessBox } from '../components/ui'
import { IconCheck, IconLock, IconSettings, IconStore } from '../components/icons'

export default function SettingsPage() {
  const { shop, setShop } = useAuth()
  const [form, setForm] = useState({ nom: '', proprietaire: '', telephone: '', adresse: '', ville: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pw, setPw] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [pwError, setPwError] = useState('')
  const [pwSuccess, setPwSuccess] = useState('')

  useEffect(() => {
    api
      .settings()
      .then((d) => {
        const s = d.shop || d
        setForm({
          nom: s.nom || '',
          proprietaire: s.proprietaire || '',
          telephone: s.telephone || '',
          adresse: s.adresse || '',
          ville: s.ville || '',
        })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const submitShop = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const d = await api.updateSettings(form)
      const s = d.shop || d
      setShop(s)
      localStorage.setItem('hanout_shop', JSON.stringify(s))
      setSuccess('Profil de la boutique mis à jour.')
    } catch (err) {
      setError(err.message)
    }
  }

  const submitPassword = async (e) => {
    e.preventDefault()
    setPwError('')
    setPwSuccess('')
    if (pw.password !== pw.password_confirmation) {
      setPwError('Les deux nouveaux mots de passe ne correspondent pas.')
      return
    }
    try {
      await api.changePassword(pw)
      setPw({ current_password: '', password: '', password_confirmation: '' })
      setPwSuccess('Mot de passe modifié.')
    } catch (err) {
      setPwError(err.message)
    }
  }

  if (loading) return <Spinner />

  return (
    <div>
      <h1 className="page-title">
        <span className="icon-chip">
          <IconSettings size={20} />
        </span>
        Paramètres
      </h1>
      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      <form className="card form-card" onSubmit={submitShop}>
        <div className="section-head">
          <span className="icon-chip">
            <IconStore size={19} />
          </span>
          <h2>Profil de la boutique</h2>
        </div>
        <div className="form-grid">
          <Field label="Nom de la boutique *">
            <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
          </Field>
          <Field label="Propriétaire *">
            <input value={form.proprietaire} onChange={(e) => setForm({ ...form, proprietaire: e.target.value })} required />
          </Field>
          <Field label="Téléphone *">
            <input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} required />
          </Field>
          <Field label="Ville">
            <input value={form.ville} onChange={(e) => setForm({ ...form, ville: e.target.value })} />
          </Field>
          <Field label="Adresse">
            <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} />
          </Field>
        </div>
        <button type="submit" className="btn btn-primary">
          <IconCheck size={16} /> Enregistrer
        </button>
      </form>

      <form className="card form-card" onSubmit={submitPassword}>
        <div className="section-head">
          <span className="icon-chip">
            <IconLock size={19} />
          </span>
          <h2>Changer le mot de passe</h2>
        </div>
        <ErrorBox error={pwError} onClose={() => setPwError('')} />
        <SuccessBox message={pwSuccess} />
        <div className="form-grid">
          <Field label="Mot de passe actuel *">
            <input type="password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} required autoComplete="current-password" />
          </Field>
          <Field label="Nouveau mot de passe *">
            <input type="password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} required autoComplete="new-password" />
          </Field>
          <Field label="Confirmer le nouveau mot de passe *">
            <input type="password" value={pw.password_confirmation} onChange={(e) => setPw({ ...pw, password_confirmation: e.target.value })} required autoComplete="new-password" />
          </Field>
        </div>
        <button type="submit" className="btn btn-primary">
          <IconCheck size={16} /> Changer le mot de passe
        </button>
      </form>
    </div>
  )
}
