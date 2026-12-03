import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { formatMAD, formatDateFr } from '../lib/utils'
import { Badge, EmptyState, ErrorBox, Spinner, StatCard } from '../components/ui'

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />
  if (error) return <ErrorBox error={error} />
  if (!data) return <EmptyState>Aucune donnée.</EmptyState>

  const ventesJour = data.ventes_jour || {}
  const alertes = data.alertes_stock || {}
  const ventesMensuelles = data.ventes_mensuelles || []
  const maxMois = Math.max(1, ...ventesMensuelles.map((m) => Number(m.total) || 0))

  return (
    <div>
      <h1 className="page-title">Tableau de bord</h1>

      <div className="stats-grid">
        <StatCard label="Crédit en cours" value={formatMAD(data.credit_en_cours)} sub="Sommes dues par les clients" accent="red" />
        <StatCard label="Ventes du jour" value={formatMAD(ventesJour.total)} sub={`${ventesJour.nombre || 0} vente(s) aujourd'hui`} accent="green" />
        <StatCard label="Caisse espèces" value={formatMAD(data.caisse?.especes ?? ventesJour.especes)} sub="Encaissé en espèces aujourd'hui" accent="blue" />
        <StatCard
          label="Alertes stock"
          value={String(alertes.count ?? 0)}
          sub={(alertes.count || 0) > 0 ? 'Produit(s) sous le seuil' : 'Stock OK'}
          accent={(alertes.count || 0) > 0 ? 'orange' : 'green'}
        />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <h2>Top 5 débiteurs</h2>
          {(data.top_debiteurs || []).length === 0 ? (
            <EmptyState>Aucun client débiteur. 🎉</EmptyState>
          ) : (
            <ul className="list-rows">
              {(data.top_debiteurs || []).map((c) => (
                <li key={c.id}>
                  <Link to={`/clients/${c.id}`}>{c.nom}</Link>
                  <strong className="text-danger">{formatMAD(c.solde)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Mouvements récents</h2>
          {(data.mouvements_recents || []).length === 0 ? (
            <EmptyState>Aucun mouvement récent.</EmptyState>
          ) : (
            <ul className="list-rows">
              {(data.mouvements_recents || []).map((m, i) => (
                <li key={m.id || i}>
                  <span>
                    {m.type === 'dette' ? '➕ Dette' : m.type === 'paiement' ? '💰 Paiement' : '🧾 Vente'}
                    {' — '}
                    {m.client_nom || m.nom || ''}
                  </span>
                  <strong className={m.type === 'paiement' ? 'text-success' : ''}>
                    {formatMAD(m.montant)}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Ventes des 6 derniers mois</h2>
        {ventesMensuelles.length === 0 ? (
          <EmptyState>Aucune vente enregistrée.</EmptyState>
        ) : (
          <div className="bar-chart">
            {ventesMensuelles.map((m, i) => (
              <div className="bar-col" key={m.mois || i}>
                <div className="bar-value">{formatMAD(m.total)}</div>
                <div
                  className="bar"
                  style={{ height: `${Math.max(4, ((Number(m.total) || 0) / maxMois) * 120)}px` }}
                  title={`${m.label || m.mois} : ${formatMAD(m.total)}`}
                />
                <div className="bar-label">{m.label || m.mois}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {(alertes.list || []).length > 0 ? (
        <section className="card">
          <h2>⚠️ Alertes stock</h2>
          <ul className="list-rows">
            {(alertes.list || []).map((p) => (
              <li key={p.id}>
                <Link to="/produits">{p.nom}</Link>
                <span>
                  Stock : <strong className="text-danger">{p.stock}</strong> (seuil {p.seuil_alerte})
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
