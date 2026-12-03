import { createContext, useContext, useEffect, useState } from 'react'
import { api, clearSession, getStoredUser, setSession } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser())
  const [shop, setShop] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hanout_shop') || 'null')
    } catch {
      return null
    }
  })

  useEffect(() => {
    // Rafraîchir le nom de la boutique depuis les paramètres quand on est connecté.
    if (!user) return
    api
      .settings()
      .then((s) => {
        const shopData = s?.shop || s || null
        if (shopData) {
          setShop(shopData)
          localStorage.setItem('hanout_shop', JSON.stringify(shopData))
        }
      })
      .catch(() => {})
  }, [user])

  const login = async (email, password) => {
    const data = await api.login(email, password)
    setSession({ token: data.token, user: data.user })
    if (data.shop) {
      setShop(data.shop)
      localStorage.setItem('hanout_shop', JSON.stringify(data.shop))
    }
    setUser(data.user)
    return data
  }

  const register = async (payload) => {
    const data = await api.register(payload)
    setSession({ token: data.token, user: data.user })
    if (data.shop) {
      setShop(data.shop)
      localStorage.setItem('hanout_shop', JSON.stringify(data.shop))
    }
    setUser(data.user)
    return data
  }

  const logout = async () => {
    try {
      await api.logout()
    } catch {
      // Même si le serveur échoue, on déconnecte côté client.
    }
    clearSession()
    localStorage.removeItem('hanout_shop')
    setUser(null)
    setShop(null)
  }

  const value = {
    user,
    shop,
    setShop,
    login,
    register,
    logout,
    isAdmin: user?.role === 'admin',
    isVendeur: user?.role === 'vendeur',
    isLecteur: user?.role === 'lecteur',
    canWrite: user?.role === 'admin' || user?.role === 'vendeur',
    canDelete: user?.role === 'admin',
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}
