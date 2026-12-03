// Minimal API client for the Hanout Manager Laravel backend.
// All calls go through the Vite dev proxy (/api -> http://127.0.0.1:8000).
// Token stored in localStorage under `hanout_token`.

export const TOKEN_KEY = 'hanout_token'
export const USER_KEY = 'hanout_user'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession({ token, user }) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors || null
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const t = token !== undefined ? token : getToken()
  if (t) headers.Authorization = `Bearer ${t}`

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!res.ok) {
    const message =
      (data && (data.message || data.error)) ||
      `Erreur ${res.status} — veuillez réessayer.`
    throw new ApiError(res.status, message, data && data.errors)
  }
  return data
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),

  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST', body: {} }),
  changePassword: (payload) => request('/auth/password', { method: 'PUT', body: payload }),

  dashboard: () => request('/dashboard'),

  clients: (search) =>
    request(`/clients${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  client: (id) => request(`/clients/${id}`),
  createClient: (body) => request('/clients', { method: 'POST', body }),
  updateClient: (id, body) => request(`/clients/${id}`, { method: 'PUT', body }),
  deleteClient: (id) => request(`/clients/${id}`, { method: 'DELETE' }),
  addDette: (id, body) => request(`/clients/${id}/dettes`, { method: 'POST', body }),
  addPaiement: (id, body) => request(`/clients/${id}/paiements`, { method: 'POST', body }),
  mouvementsClient: (id) => request(`/clients/${id}/mouvements`),
  relances: () => request('/relances'),

  produits: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return request(`/produits${q ? `?${q}` : ''}`)
  },
  produit: (id) => request(`/produits/${id}`),
  createProduit: (body) => request('/produits', { method: 'POST', body }),
  updateProduit: (id, body) => request(`/produits/${id}`, { method: 'PUT', body }),
  deleteProduit: (id) => request(`/produits/${id}`, { method: 'DELETE' }),
  alertesStock: () => request('/produits/alertes'),

  createVente: (body) => request('/ventes', { method: 'POST', body }),
  ventes: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return request(`/ventes${q ? `?${q}` : ''}`)
  },
  vente: (id) => request(`/ventes/${id}`),
  caisseJour: () => request('/caisse/jour'),

  fournisseurs: () => request('/fournisseurs'),
  fournisseur: (id) => request(`/fournisseurs/${id}`),
  createFournisseur: (body) => request('/fournisseurs', { method: 'POST', body }),
  updateFournisseur: (id, body) => request(`/fournisseurs/${id}`, { method: 'PUT', body }),
  deleteFournisseur: (id) => request(`/fournisseurs/${id}`, { method: 'DELETE' }),
  addDetteFournisseur: (id, body) =>
    request(`/fournisseurs/${id}/dettes`, { method: 'POST', body }),
  addPaiementFournisseur: (id, body) =>
    request(`/fournisseurs/${id}/paiements`, { method: 'POST', body }),

  depenses: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return request(`/depenses${q ? `?${q}` : ''}`)
  },
  createDepense: (body) => request('/depenses', { method: 'POST', body }),
  updateDepense: (id, body) => request(`/depenses/${id}`, { method: 'PUT', body }),
  deleteDepense: (id) => request(`/depenses/${id}`, { method: 'DELETE' }),
  totauxDepenses: () => request('/depenses/totaux'),

  settings: () => request('/settings/shop'),
  updateSettings: (body) => request('/settings/shop', { method: 'PUT', body }),

  equipe: () => request('/equipe'),
  addMembre: (body) => request('/equipe', { method: 'POST', body }),
  updateMembre: (id, body) => request(`/equipe/${id}`, { method: 'PUT', body }),
  deleteMembre: (id) => request(`/equipe/${id}`, { method: 'DELETE' }),
}
