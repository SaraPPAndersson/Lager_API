import { useState } from 'react'
import { useAuth } from './auth/useAuth'
import UserDialog from './components/UserDialog'
import LoginPage from './pages/LoginPage'
import ProductsPage from './pages/ProductsPage'

export default function App() {
  const { user, loading, signOut } = useAuth()
  const [showUserDialog, setShowUserDialog] = useState(false)

  if (loading) return <p className="center muted">Laddar...</p>

  // Inte inloggad: visa inloggningssidan
  if (!user) return <LoginPage />

  const isAdmin = user.roles.includes('Admin')

  // Inloggad: toppfält med namn och utloggning, sedan artikelsidan
  return (
    <div className="app">
      <header className="topbar">
        <strong>LagerAPI</strong>
        <div className="user">
          <span className="muted">
            {user.fullName || user.email} ({user.roles.join(', ')})
          </span>
          {isAdmin && (
            <button className="secondary" onClick={() => setShowUserDialog(true)}>
              Ny användare
            </button>
          )}
          <button className="secondary" onClick={signOut}>
            Logga ut
          </button>
        </div>
      </header>
      <main className="page">
        <ProductsPage />
      </main>

      {showUserDialog && <UserDialog onClose={() => setShowUserDialog(false)} />}
    </div>
  )
}
