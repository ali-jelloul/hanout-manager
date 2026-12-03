import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import ClientsPage from './pages/ClientsPage'
import ClientDetailPage from './pages/ClientDetailPage'
import RelancesPage from './pages/RelancesPage'
import ProduitsPage from './pages/ProduitsPage'
import VentesPage from './pages/VentesPage'
import FournisseursPage from './pages/FournisseursPage'
import DepensesPage from './pages/DepensesPage'
import SettingsPage from './pages/SettingsPage'
import EquipePage from './pages/EquipePage'

function RequireAuth({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/connexion" replace />
  return children
}

function RequireAdmin({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/connexion" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

function GuestOnly({ children }) {
  const { user } = useAuth()
  if (user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/connexion"
            element={
              <GuestOnly>
                <LoginPage />
              </GuestOnly>
            }
          />
          <Route
            path="/inscription"
            element={
              <GuestOnly>
                <RegisterPage />
              </GuestOnly>
            }
          />
          <Route
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/:id" element={<ClientDetailPage />} />
            <Route path="/relances" element={<RelancesPage />} />
            <Route path="/produits" element={<ProduitsPage />} />
            <Route path="/ventes" element={<VentesPage />} />
            <Route path="/fournisseurs" element={<FournisseursPage />} />
            <Route path="/depenses" element={<DepensesPage />} />
            <Route
              path="/parametres"
              element={
                <RequireAdmin>
                  <SettingsPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/equipe"
              element={
                <RequireAdmin>
                  <EquipePage />
                </RequireAdmin>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
