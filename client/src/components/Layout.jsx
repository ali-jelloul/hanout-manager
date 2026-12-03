import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { initials, roleLabel } from '../lib/utils'
import {
  IconBell,
  IconBox,
  IconHome,
  IconLogout,
  IconReceipt,
  IconSettings,
  IconStore,
  IconTruck,
  IconUser,
  IconUsers,
  IconWallet,
} from './icons'

const NAV = [
  { to: '/', label: 'Tableau de bord', icon: IconHome, end: true, roles: ['admin', 'vendeur', 'lecteur'] },
  { to: '/clients', label: 'Clients', icon: IconUsers, roles: ['admin', 'vendeur', 'lecteur'] },
  { to: '/relances', label: 'Relances', icon: IconBell, roles: ['admin', 'vendeur', 'lecteur'] },
  { to: '/produits', label: 'Produits', icon: IconBox, roles: ['admin', 'vendeur', 'lecteur'] },
  { to: '/ventes', label: 'Ventes', icon: IconReceipt, roles: ['admin', 'vendeur', 'lecteur'] },
  { to: '/fournisseurs', label: 'Fournisseurs', icon: IconTruck, roles: ['admin', 'vendeur', 'lecteur'] },
  { to: '/depenses', label: 'Dépenses', icon: IconWallet, roles: ['admin', 'vendeur', 'lecteur'] },
  { to: '/parametres', label: 'Paramètres', icon: IconSettings, roles: ['admin'] },
  { to: '/equipe', label: 'Équipe', icon: IconUser, roles: ['admin'] },
]

export default function Layout() {
  const { user, shop, logout, isLecteur } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/connexion')
  }

  const items = NAV.filter((n) => n.roles.includes(user?.role))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="shop-brand">
          <div className="shop-logo">
            <IconStore size={26} />
          </div>
          <div>
            <div className="shop-name">{shop?.nom || 'Hanout Manager'}</div>
            <div className="shop-city">{shop?.ville || 'Gestion de hanout'}</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-item">
              <span className="nav-icon">
                <n.icon size={19} />
              </span>
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="sidebar-user-row">
            <span className="avatar">{initials(user?.name)}</span>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <div className="user-role">
            <span className={`role-badge role-${user?.role}`}>{roleLabel(user?.role)}</span>
            {isLecteur ? <span className="badge badge-info">Lecture seule</span> : null}
          </div>
          <button type="button" className="btn btn-outline btn-block" onClick={handleLogout}>
            <IconLogout size={16} /> Déconnexion
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-shop">
            <strong>{shop?.nom || 'Hanout Manager'}</strong>
            <span className={`role-badge role-${user?.role}`}>{roleLabel(user?.role)}</span>
            {isLecteur ? <span className="badge badge-info">Lecture seule</span> : null}
          </div>
          <div className="topbar-user">
            <span className="avatar avatar-sm">{initials(user?.name)}</span>
            <span>{user?.name}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <IconLogout size={16} /> Déconnexion
            </button>
          </div>
        </header>

        <nav className="mobile-nav">
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="mobile-nav-item">
              <span className="nav-icon">
                <n.icon size={19} />
              </span>
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
