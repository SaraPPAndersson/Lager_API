import { useState } from 'react'
import { useAuth } from './auth/useAuth'
import AppShell from './components/AppShell'
import UserDialog from './components/UserDialog'
import LoginPage from './pages/LoginPage'
import ProductsPage from './pages/ProductsPage'

export default function App() {
  const { user, loading } = useAuth()
  const [showUserDialog, setShowUserDialog] = useState(false)

  if (loading) return <p className="center muted">Laddar...</p>

  // Inte inloggad: visa inloggningssidan
  if (!user) return <LoginPage />

  // Inloggad: sidans ram (sidhuvud och meny) med artikelsidan i mitten
  return (
    <AppShell onOpenUsers={() => setShowUserDialog(true)}>
      <ProductsPage />

      {showUserDialog && <UserDialog onClose={() => setShowUserDialog(false)} />}
    </AppShell>
  )
}
