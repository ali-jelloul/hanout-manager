import { describe, expect, it } from 'vitest'
import {
  calculerSolde,
  estEnRetard,
  formatMAD,
  initials,
  joursDepuis,
  resteAPayer,
  round2,
  totalLigne,
  totalVente,
} from './utils'

describe('formatMAD', () => {
  it('formate un montant en dirhams', () => {
    expect(formatMAD(1250)).toBe('1 250,00 MAD')
  })
  it('formate zéro', () => {
    expect(formatMAD(0)).toBe('0,00 MAD')
  })
  it('formate les décimales', () => {
    expect(formatMAD(99.5)).toBe('99,50 MAD')
  })
  it('tolère les valeurs nulles ou non numériques', () => {
    expect(formatMAD(null)).toBe('0,00 MAD')
    expect(formatMAD(undefined)).toBe('0,00 MAD')
  })
})

describe('calculerSolde — solde = dettes − paiements', () => {
  it('solde simple', () => {
    expect(calculerSolde(500, 200)).toBe(300)
  })
  it('solde nul quand tout est payé', () => {
    expect(calculerSolde(250, 250)).toBe(0)
  })
  it('solde nul sans dette', () => {
    expect(calculerSolde(0, 0)).toBe(0)
  })
  it('arrondit à 2 décimales', () => {
    expect(calculerSolde(100.005, 0)).toBe(100.01)
  })
})

describe('resteAPayer — après un paiement partiel', () => {
  it('paiement partiel', () => {
    expect(resteAPayer(500, 200)).toBe(300)
  })
  it('paiement total', () => {
    expect(resteAPayer(500, 500)).toBe(0)
  })
  it('ne descend jamais sous zéro (trop-perçu)', () => {
    expect(resteAPayer(100, 150)).toBe(0)
  })
})

describe('totalVente — lignes × quantités', () => {
  it('une ligne', () => {
    expect(totalLigne(12.5, 4)).toBe(50)
  })
  it('plusieurs lignes', () => {
    expect(
      totalVente([
        { prix_vente: 10, quantite: 3 },
        { prix_vente: 25.5, quantite: 2 },
        { prix_vente: 5, quantite: 10 },
      ])
    ).toBe(131)
  })
  it('vente vide', () => {
    expect(totalVente([])).toBe(0)
  })
  it('quantité zéro', () => {
    expect(totalVente([{ prix_vente: 10, quantite: 0 }])).toBe(0)
  })
  it('arrondit les centimes', () => {
    expect(totalLigne(3.33, 3)).toBe(9.99)
    expect(round2(0.1 + 0.2)).toBe(0.3)
  })
})

describe('estEnRetard — dette de plus de 30 jours', () => {
  const ref = new Date('2026-12-03T12:00:00')
  it('dette de 31 jours : en retard', () => {
    expect(estEnRetard('2026-11-02', ref)).toBe(true)
  })
  it('dette de 30 jours : pas encore en retard', () => {
    expect(estEnRetard('2026-11-03', ref)).toBe(false)
  })
  it('dette récente : pas en retard', () => {
    expect(estEnRetard('2026-12-01', ref)).toBe(false)
  })
  it('sans date : pas en retard', () => {
    expect(estEnRetard(null, ref)).toBe(false)
    expect(estEnRetard('', ref)).toBe(false)
  })
})

describe('joursDepuis', () => {
  it('compte les jours écoulés', () => {
    expect(joursDepuis('2026-11-03', new Date('2026-12-03T12:00:00'))).toBe(30)
  })
  it('retourne null sans date', () => {
    expect(joursDepuis(null)).toBeNull()
  })
})

describe('initials — initiales pour les avatars', () => {
  it('deux mots : première lettre de chacun', () => {
    expect(initials('Mohamed Ali')).toBe('MA')
  })
  it('un seul mot : deux premières lettres', () => {
    expect(initials('Fatima')).toBe('FA')
  })
  it('nom vide : point d’interrogation', () => {
    expect(initials('')).toBe('?')
    expect(initials(null)).toBe('?')
  })
})
