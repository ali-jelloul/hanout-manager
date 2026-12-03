import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DashboardPage from '../pages/DashboardPage'
import { api } from '../lib/api'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, api: { ...actual.api, dashboard: vi.fn() } }
})

describe('DashboardPage', () => {
  it('affiche les cartes de statistiques et le top débiteurs', async () => {
    api.dashboard.mockResolvedValue({
      credit_en_cours: 1250,
      ventes_jour: { total: 480.5, especes: 400, credit: 80.5, nombre: 6 },
      caisse: { especes: 400 },
      alertes_stock: { count: 1, list: [{ id: 9, nom: 'Sucre 1kg', stock: 2, seuil_alerte: 5 }] },
      top_debiteurs: [{ id: 1, nom: 'Mohamed', solde: 800 }],
      mouvements_recents: [{ id: 1, type: 'paiement', client_nom: 'Mohamed', montant: 200 }],
      ventes_mensuelles: [
        { mois: '2026-07', label: 'juil.', total: 1000 },
        { mois: '2026-08', label: 'août', total: 1500 },
      ],
    })

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    )

    await waitFor(() => expect(screen.getByText('Crédit en cours')).toBeInTheDocument())
    expect(screen.getByText('1 250,00 MAD')).toBeInTheDocument()
    expect(screen.getByText('Mohamed')).toBeInTheDocument()
    expect(screen.getByText('Sucre 1kg')).toBeInTheDocument()
    expect(screen.getByText('juil.')).toBeInTheDocument()
  })
})
