// Pure helpers for Hanout Manager — covered by Vitest tests.
// Money is stored in MAD as a number (dirhams, 2 decimals).

export function formatMAD(value) {
  const n = Number(value) || 0
  // fr-FR donne « 1 250,00 » (espace insécable étroit) ; on normalise en
  // espace simple pour un affichage et des tests stables.
  return (
    n
      .toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .replace(/[\u202F\u00A0]/g, ' ') + ' MAD'
  )
}

export function formatDateFr(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Solde d'un client = total des dettes − total des paiements. */
export function calculerSolde(totalDettes, totalPaiements) {
  return round2((Number(totalDettes) || 0) - (Number(totalPaiements) || 0))
}

/** Reste à payer après un paiement partiel. */
export function resteAPayer(solde, montantPaiement) {
  return round2(Math.max(0, (Number(solde) || 0) - (Number(montantPaiement) || 0)))
}

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

/** Total d'une ligne de vente : prix unitaire × quantité. */
export function totalLigne(prixUnitaire, quantite) {
  return round2((Number(prixUnitaire) || 0) * (Number(quantite) || 0))
}

/** Total d'une vente : somme des lignes. */
export function totalVente(lignes) {
  return round2((lignes || []).reduce((s, l) => s + totalLigne(l.prix_vente ?? l.prix, l.quantite), 0))
}

/** Une dette est en retard si elle date de plus de 30 jours. */
export function estEnRetard(dateDette, ref = new Date()) {
  if (!dateDette) return false
  const d = new Date(dateDette)
  if (Number.isNaN(d.getTime())) return false
  const diffJours = (new Date(ref).setHours(0, 0, 0, 0) - d.setHours(0, 0, 0, 0)) / 86400000
  return diffJours > 30
}

export function joursDepuis(dateStr, ref = new Date()) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return null
  return Math.floor((new Date(ref).setHours(0, 0, 0, 0) - d.setHours(0, 0, 0, 0)) / 86400000)
}

export const CATEGORIES_DEPENSE = [
  { value: 'loyer', label: 'Loyer' },
  { value: 'electricite', label: 'Électricité' },
  { value: 'transport', label: 'Transport' },
  { value: 'autre', label: 'Autre' },
]

export const CATEGORIES_PRODUIT = [
  'Alimentation',
  'Boissons',
  'Hygiène',
  'Entretien',
  'Bazar',
  'Autre',
]

export const ROLES = {
  admin: 'Admin',
  vendeur: 'Vendeur',
  lecteur: 'Lecteur',
}

export function roleLabel(role) {
  return ROLES[role] || role || '—'
}

/** Initiales d'un nom pour les avatars (ex. « Mohamed Ali » → « MA »). */
export function initials(name) {
  if (!name) return '?'
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
