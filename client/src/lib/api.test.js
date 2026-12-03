import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, TOKEN_KEY, clearSession, getToken, setSession } from './api'

function mockFetchOnce(status, body) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  })
  return globalThis.fetch
}

describe('session token (localStorage, clé hanout_token)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('setSession stocke le token et l’utilisateur', () => {
    setSession({ token: 'tok-123', user: { id: 1, name: 'Ali', role: 'admin' } })
    expect(getToken()).toBe('tok-123')
    expect(localStorage.getItem(TOKEN_KEY)).toBe('tok-123')
  })

  it('clearSession supprime le token', () => {
    setSession({ token: 'tok-123', user: { id: 1 } })
    clearSession()
    expect(getToken()).toBeNull()
  })
})

describe('api client', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('envoie le Bearer token sur les appels authentifiés', async () => {
    setSession({ token: 'tok-abc', user: { id: 1 } })
    const fetchMock = mockFetchOnce(200, { credit_en_cours: 1250 })
    const data = await api.dashboard()
    expect(data.credit_en_cours).toBe(1250)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/dashboard',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer tok-abc' }),
      })
    )
  })

  it('appelle /api/auth/login avec email et mot de passe', async () => {
    const fetchMock = mockFetchOnce(200, { user: { id: 1 }, token: 't' })
    await api.login('a@b.ma', 'secret')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'a@b.ma', password: 'secret' }),
      })
    )
  })

  it('lève une ApiError 401 sur identifiants incorrects', async () => {
    mockFetchOnce(401, { message: 'Identifiants incorrects.' })
    await expect(api.login('a@b.ma', 'mauvais')).rejects.toBeInstanceOf(ApiError)
    await expect(api.login('a@b.ma', 'mauvais')).rejects.toMatchObject({ status: 401 })
  })

  it('lève une ApiError 403 avec le message de rôle', async () => {
    mockFetchOnce(403, { message: 'Votre rôle ne permet pas cette action.' })
    await expect(api.equipe()).rejects.toMatchObject({
      status: 403,
      message: 'Votre rôle ne permet pas cette action.',
    })
  })

  it('crée une vente avec lignes et paiement', async () => {
    const fetchMock = mockFetchOnce(201, { id: 1, total: 131 })
    const vente = await api.createVente({
      lignes: [{ produit_id: 1, quantite: 3 }],
      paiement: 'especes',
    })
    expect(vente.total).toBe(131)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/ventes',
      expect.objectContaining({ method: 'POST' })
    )
  })

  it('encode la recherche clients dans l’URL', async () => {
    const fetchMock = mockFetchOnce(200, [])
    await api.clients('mohamed')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/clients?search=mohamed',
      expect.anything()
    )
  })
})
