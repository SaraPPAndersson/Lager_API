import { useAuth } from './context/auth'
import LoginPage from './pages/LoginPage'
import './styles/App.css'

export default function App() {
  const { user, loading, signOut } = useAuth()

  if (loading) return <p className="center muted">Laddar...</p>

  // Inte inloggad: visa inloggningssidan
  if (!user) return <LoginPage />

  // Inloggad: platshållare tills artikelsidan finns
  return (
    <main className="center">
      <div className="card">
        <h1>Hej, {user.fullName || user.email}!</h1>
        <p className="muted">Roll: {user.roles.join(', ')}</p>
        <button onClick={signOut}>Logga ut</button>
      </div>
    </main>
  )
}
