import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RelancesPage from './RelancesPage'
import { api } from '../lib/api'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, api: { ...actual.api, relances: vi.fn() } }
})

describe('RelancesPage', () => {
  it('affiche le badge En retard pour une dette de plus de 30 jours et le bouton WhatsApp', async () => {
    api.relances.mockResolvedValue([
      {
        id: 1,
        nom: 'Fatima',
        telephone: '0612345678',
        solde: 350,
        plus_dette: '2026-10-01',
        message_relance: 'Bonjour Fatima, il vous reste 350,00 MAD à régler.',
        lien_whatsapp: 'https://wa.me/212612345678?text=Bonjour',
      },
      {
        id: 2,
        nom: 'Youssef',
        telephone: '0698765432',
        solde: 120,
        plus_dette: new Date().toISOString().slice(0, 10),
        message_relance: 'Bonjour Youssef, il vous reste 120,00 MAD à régler.',
        lien_whatsapp: null,
      },
    ])

    render(
      <MemoryRouter>
        <RelancesPage />
      </MemoryRouter>
    )

    await waitFor(() => expect(screen.getByText('Fatima')).toBeInTheDocument())
    expect(screen.getByText('En retard (+30 jours)')).toBeInTheDocument()
    expect(screen.getByText('350,00 MAD')).toBeInTheDocument()
    const wa = screen.getByText('💬 Envoyer par WhatsApp')
    expect(wa.closest('a')).toHaveAttribute('href', 'https://wa.me/212612345678?text=Bonjour')
    expect(wa.closest('a')).toHaveAttribute('target', '_blank')
    // Le client récent n'a pas de badge de retard
    expect(screen.queryAllByText('En retard (+30 jours)')).toHaveLength(1)
    expect(screen.getByText('Pas de numéro WhatsApp disponible.')).toBeInTheDocument()
  })
})
