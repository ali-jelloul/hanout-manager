import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { ErrorBox, Field } from '../components/ui'
import { IconStore } from '../components/icons'

const empty = {
  shopNom: '',
  proprietaire: '',
  telephone: '',
  adresse: '',
  ville: '',
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
}

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    if (form.password !== form.password_confirmation) {
      setError('Les deux mots de passe ne correspondent pas.')
      return
    }
    setLoading(true)
    try {
      await register({
        shop: {
          nom: form.shopNom,
          proprietaire: form.proprietaire,
          telephone: form.telephone,
          adresse: form.adresse,
          ville: form.ville,
        },
        user: {
          name: form.name,
          email: form.email,
          password: form.password,
          password_confirmation: form.password_confirmation,
        },
      })
      navigate('/')
    } catch (err) {
      setError(err.message || "Inscription impossible.")
      if (err.errors) setFieldErrors(err.errors)
    } finally {
      setLoading(false)
    }
  }

  const fe = (k) => (fieldErrors[k] ? <span className="field-error">{fieldErrors[k][0]}</span> : null)

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-logo">
          <IconStore size={34} />
        </div>
        <h1>Créer ma boutique</h1>
        <p className="auth-sub">
          Créez votre boutique et votre compte administrateur en une seule étape.
        </p>
        <form onSubmit={submit}>
          <ErrorBox error={error} />
          <h2 className="form-section">Votre boutique</h2>
          <div className="form-grid">
            <Field label="Nom de la boutique *">
              <input value={form.shopNom} onChange={set('shopNom')} required placeholder="Hanout Al Baraka" />
              {fe('shop.nom')}
            </Field>
            <Field label="Propriétaire *">
              <input value={form.proprietaire} onChange={set('proprietaire')} required placeholder="Nom complet" />
            </Field>
            <Field label="Téléphone *">
              <input value={form.telephone} onChange={set('telephone')} required placeholder="06 XX XX XX XX" />
            </Field>
            <Field label="Ville">
              <input value={form.ville} onChange={set('ville')} placeholder="Casablanca" />
            </Field>
            <Field label="Adresse">
              <input value={form.adresse} onChange={set('adresse')} placeholder="Rue, quartier…" />
            </Field>
          </div>

          <h2 className="form-section">Votre compte administrateur</h2>
          <div className="form-grid">
            <Field label="Nom complet *">
              <input value={form.name} onChange={set('name')} required placeholder="Votre nom" />
            </Field>
            <Field label="Email *">
              <input type="email" value={form.email} onChange={set('email')} required placeholder="vous@exemple.ma" />
              {fe('user.email')}
            </Field>
            <Field label="Mot de passe *">
              <input type="password" value={form.password} onChange={set('password')} required autoComplete="new-password" placeholder="8 caractères minimum" />
            </Field>
            <Field label="Confirmer le mot de passe *">
              <input type="password" value={form.password_confirmation} onChange={set('password_confirmation')} required autoComplete="new-password" placeholder="Répétez le mot de passe" />
            </Field>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Création…' : 'Créer ma boutique'}
          </button>
        </form>
        <p className="auth-foot">
          Déjà un compte ? <Link to="/connexion">Se connecter</Link>
        </p>
      </div>
    </div>
  )
}
