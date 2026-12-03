import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatMAD, formatDateFr, totalLigne, totalVente } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Field, Spinner, SuccessBox } from '../components/ui'

export default function VentesPage() {
  const { canWrite, isLecteur } = useAuth()
  const [produits, setProduits] = useState([])
  const [clients, setClients] = useState([])
  const [ventes, setVentes] = useState([])
  const [caisse, setCaisse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filtreDate, setFiltreDate] = useState('')
  const [filtrePaiement, setFiltrePaiement] = useState('')

  // Formulaire de vente
  const [lignes, setLignes] = useState([{ produit_id: '', quantite: 1 }])
  const [paiement, setPaiement] = useState('especes')
  const [clientId, setClientId] = useState('')
  const [dateVente, setDateVente] = useState('')

  const loadVentes = (date, pay) => {
    api
      .ventes({ ...(date ? { date } : {}), ...(pay ? { paiement: pay } : {}) })
      .then((d) => setVentes(Array.isArray(d) ? d : d.data || []))
      .catch((err) => setError(err.message))
  }

  useEffect(() => {
    api.produits().then((d) => setProduits(Array.isArray(d) ? d : d.data || [])).catch(() => {})
    api.clients().then((d) => setClients(Array.isArray(d) ? d : d.data || [])).catch(() => {})
    api.caisseJour().then(setCaisse).catch(() => {})
    loadVentes('', '')
    setLoading(false)
  }, [])

  useEffect(() => {
    loadVentes(filtreDate, filtrePaiement)
  }, [filtreDate, filtrePaiement])

  const lignesAvecPrix = useMemo(
    () =>
      lignes.map((l) => {
        const p = produits.find((x) => String(x.id) === String(l.produit_id))
        return { ...l, produit: p, prix_vente: p?.prix_vente, sousTotal: p ? totalLigne(p.prix_vente, l.quantite) : 0 }
      }),
    [lignes, produits]
  )
  const total = totalVente(lignesAvecPrix)

  const setLigne = (i, patch) =>
    setLignes((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const lignesValides = lignes
      .filter((l) => l.produit_id && Number(l.quantite) > 0)
      .map((l) => ({ produit_id: Number(l.produit_id), quantite: Number(l.quantite) }))
    if (lignesValides.length === 0) {
      setError('Ajoutez au moins un produit à la vente.')
      return
    }
    if (paiement === 'credit' && !clientId) {
      setError('Choisissez un client pour une vente à crédit.')
      return
    }
    try {
      await api.createVente({
        ...(clientId ? { client_id: Number(clientId) } : {}),
        lignes: lignesValides,
        paiement,
        ...(dateVente ? { date_vente: dateVente } : {}),
      })
      setSuccess(`Vente enregistrée — total ${formatMAD(total)}.`)
      setLignes([{ produit_id: '', quantite: 1 }])
      setClientId('')
      setPaiement('especes')
      setDateVente('')
      loadVentes(filtreDate, filtrePaiement)
      api.caisseJour().then(setCaisse).catch(() => {})
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <h1 className="page-title">Ventes</h1>
      {isLecteur ? <p><Badge tone="info">Lecture seule</Badge></p> : null}
      <ErrorBox error={error} onClose={() => setError('')} />
      <SuccessBox message={success} />

      {caisse ? (
        <div className="stats-grid">
          <div className="stat-card accent-green">
            <div className="stat-label">Caisse du jour — total</div>
            <div className="stat-value">{formatMAD(caisse.total)}</div>
            <div className="stat-sub">{caisse.nombre || 0} vente(s)</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Espèces</div>
            <div className="stat-value">{formatMAD(caisse.especes)}</div>
          </div>
          <div className="stat-card accent-red">
            <div className="stat-label">Crédit</div>
            <div className="stat-value">{formatMAD(caisse.credit)}</div>
          </div>
        </div>
      ) : null}

      {canWrite ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>🧾 Nouvelle vente</h2>
          <div className="vente-lignes">
            {lignesAvecPrix.map((l, i) => (
              <div key={i} className="vente-ligne">
                <select value={l.produit_id} onChange={(e) => setLigne(i, { produit_id: e.target.value })} required>
                  <option value="">— Choisir un produit —</option>
                  {produits.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nom} — {formatMAD(p.prix_vente)} (stock {p.stock})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={l.quantite}
                  onChange={(e) => setLigne(i, { quantite: e.target.value })}
                  aria-label="Quantité"
                  className="qty-input"
                />
                <span className="ligne-total">{formatMAD(l.sousTotal)}</span>
                {lignes.length > 1 ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))}>
                    ✕
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => setLignes((ls) => [...ls, { produit_id: '', quantite: 1 }])}>
            + Ajouter une ligne
          </button>

          <div className="form-grid">
            <Field label="Mode de paiement">
              <div className="toggle-group" role="group" aria-label="Mode de paiement">
                <button type="button" className={paiement === 'especes' ? 'toggle active' : 'toggle'} onClick={() => setPaiement('especes')}>
                  💵 Espèces
                </button>
                <button type="button" className={paiement === 'credit' ? 'toggle active' : 'toggle'} onClick={() => setPaiement('credit')}>
                  📒 Crédit
                </button>
              </div>
            </Field>
            {paiement === 'credit' ? (
              <Field label="Client (obligatoire pour le crédit) *">
                <select value={clientId} onChange={(e) => setClientId(e.target.value)} required>
                  <option value="">— Choisir un client —</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nom} (solde {formatMAD(c.solde)})
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}
            <Field label="Date (facultatif)">
              <input type="date" value={dateVente} onChange={(e) => setDateVente(e.target.value)} />
            </Field>
          </div>

          <div className="vente-total">
            Total : <strong>{formatMAD(total)}</strong>
          </div>
          <button type="submit" className="btn btn-primary">
            Enregistrer la vente
          </button>
        </form>
      ) : null}

      <section className="card">
        <h2>Historique des ventes</h2>
        <div className="toolbar">
          <input type="date" value={filtreDate} onChange={(e) => setFiltreDate(e.target.value)} className="filter-select" />
          <select value={filtrePaiement} onChange={(e) => setFiltrePaiement(e.target.value)} className="filter-select">
            <option value="">Tous paiements</option>
            <option value="especes">Espèces</option>
            <option value="credit">Crédit</option>
          </select>
        </div>
        {loading ? (
          <Spinner />
        ) : ventes.length === 0 ? (
          <EmptyState>Aucune vente pour ces filtres.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Client</th>
                  <th>Paiement</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {ventes.map((v) => (
                  <tr key={v.id}>
                    <td>{formatDateFr(v.date_vente || v.created_at)}</td>
                    <td>{v.client?.nom || v.client_nom || '—'}</td>
                    <td>
                      {v.paiement === 'credit' ? <Badge tone="warning">Crédit</Badge> : <Badge tone="success">Espèces</Badge>}
                    </td>
                    <td>{formatMAD(v.total)}</td>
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
