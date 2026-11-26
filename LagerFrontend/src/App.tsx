import { useAuth } from './context/auth'
import LoginPage from './pages/LoginPage'
import ProductsPage from './pages/ProductsPage'
import './styles/App.css'

export default function App() {
  const { user, loading, signOut } = useAuth()

  if (loading) return <p className="center muted">Laddar...</p>

  // Inte inloggad: visa inloggningssidan
  if (!user) return <LoginPage />

  // Inloggad: toppfält med namn och utloggning, sedan artikelsidan
  return (
    <div className="app">
      <header className="topbar">
        <strong>LagerAPI</strong>
        <div className="user">
          <span className="muted">
            {user.fullName || user.email} ({user.roles.join(', ')})
          </span>
          <button className="secondary" onClick={signOut}>
            Logga ut
          </button>
        </div>
      </header>
      <main className="page">
        <ProductsPage />
      </main>
    </div>
  )
}
