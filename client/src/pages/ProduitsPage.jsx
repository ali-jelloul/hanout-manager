import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { CATEGORIES_PRODUIT, formatMAD } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, SuccessBox } from '../components/ui'
import { IconAlertTriangle, IconBox, IconCheck, IconEdit, IconPlus, IconSearch, IconTrash } from '../components/icons'

const empty = { nom: '', categorie: 'Alimentation', prix_achat: '', prix_vente: '', stock: '', seuil_alerte: '5', code_barres: '' }

export default function ProduitsPage() {
  const { canWrite, canDelete, isLecteur } = useAuth()
  const [produits, setProduits] = useState([])
  const [alertes, setAlertes] = useState([])
  const [search, setSearch] = useState('')
  const [categorie, setCategorie] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)

  const load = (q, cat) => {
    setLoading(true)
    api
      .produits({ ...(q ? { search: q } : {}), ...(cat ? { categorie: cat } : {}) })
      .then((d) => setProduits(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
    api.alertesStock().then((d) => setAlertes(Array.isArray(d) ? d : d.data || [])).catch(() => {})
  }

  useEffect(() => {
    load('', '')
  }, [])

  useEffect(() => {
    const t = setTimeout(() => load(search, categorie), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categorie])

  const openNew = () => {
    setEditing(null)
    setForm(empty)
    setShowForm(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      nom: p.nom,
      categorie: p.categorie || 'Autre',
      prix_achat: p.prix_achat,
      prix_vente: p.prix_vente,
      stock: p.stock,
      seuil_alerte: p.seuil_alerte,
      code_barres: p.code_barres || '',
    })
    setShowForm(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const payload = {
      ...form,
      prix_achat: Number(form.prix_achat),
      prix_vente: Number(form.prix_vente),
      stock: Number(form.stock),
      seuil_alerte: Number(form.seuil_alerte),
    }
    try {
      if (editing) {
        await api.updateProduit(editing.id, payload)
        setSuccess('Produit modifié.')
      } else {
        await api.createProduit(payload)
        setSuccess('Produit ajouté.')
      }
      setShowForm(false)
      setEditing(null)
      load(search, categorie)
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async (p) => {
    if (!window.confirm(`Supprimer le produit « ${p.nom} » ?`)) return
    try {
      await api.deleteProduit(p.id)
      setSuccess('Produit supprimé.')
      load(search, categorie)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">
          <span className="icon-chip">
            <IconBox size={20} />
          </span>
          Produits
        </h1>
        {canWrite ? (
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <IconPlus size={16} /> Nouveau produit
          </button>
        ) : null}
      </div>
      {isLecteur ? <p><Badge tone="info">Lecture seule</Badge></p> : null}
      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {alertes.length > 0 ? (
        <section className="alert-box">
          <strong>
            <IconAlertTriangle size={17} /> Alertes stock ({alertes.length})
          </strong>
          <ul>
            {alertes.map((p) => (
              <li key={p.id}>
                {p.nom} — stock {p.stock} (seuil {p.seuil_alerte})
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {showForm && canWrite ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>{editing ? 'Modifier le produit' : 'Nouveau produit'}</h2>
          <div className="form-grid">
            <Field label="Nom *">
              <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
            </Field>
            <Field label="Catégorie">
              <select value={form.categorie} onChange={(e) => setForm({ ...form, categorie: e.target.value })}>
                {CATEGORIES_PRODUIT.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Prix d'achat (MAD) *">
              <input type="number" min="0" step="0.01" value={form.prix_achat} onChange={(e) => setForm({ ...form, prix_achat: e.target.value })} required />
            </Field>
            <Field label="Prix de vente (MAD) *">
              <input type="number" min="0" step="0.01" value={form.prix_vente} onChange={(e) => setForm({ ...form, prix_vente: e.target.value })} required />
            </Field>
            <Field label="Stock *">
              <input type="number" min="0" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
            </Field>
            <Field label="Seuil d'alerte">
              <input type="number" min="0" step="1" value={form.seuil_alerte} onChange={(e) => setForm({ ...form, seuil_alerte: e.target.value })} />
            </Field>
            <Field label="Code-barres">
              <input value={form.code_barres} onChange={(e) => setForm({ ...form, code_barres: e.target.value })} />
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
          <input type="search" placeholder="Rechercher un produit…" value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" />
        </div>
        <select value={categorie} onChange={(e) => setCategorie(e.target.value)} className="filter-select">
          <option value="">Toutes catégories</option>
          {CATEGORIES_PRODUIT.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : produits.length === 0 ? (
        <EmptyState icon={IconBox}>Aucun produit trouvé.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Produit</th>
                <th>Catégorie</th>
                <th>Prix d'achat</th>
                <th>Prix de vente</th>
                <th>Stock</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {produits.map((p) => {
                const low = Number(p.stock) <= Number(p.seuil_alerte)
                return (
                  <tr key={p.id}>
                    <td>
                      {p.nom}
                      {low ? (
                        <>
                          {' '}
                          <Badge tone="warning">Stock faible</Badge>
                        </>
                      ) : null}
                    </td>
                    <td>{p.categorie || '—'}</td>
                    <td>{formatMAD(p.prix_achat)}</td>
                    <td>{formatMAD(p.prix_vente)}</td>
                    <td className={low ? 'text-danger strong' : ''}>{p.stock}</td>
                    <td className="row-actions">
                      {canWrite ? (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>
                          <IconEdit size={15} /> Modifier
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(p)}>
                          <IconTrash size={15} /> Supprimer
                        </button>
                      ) : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
