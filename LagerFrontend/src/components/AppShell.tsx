import type { ReactNode } from 'react'
import { useAuth } from '../auth/useAuth'
import Brand from './Brand'

interface Props {
  children: ReactNode
  // Öppnar rutan där Admin skapar nya användare
  onOpenUsers: () => void
}

// Sidans ram: mörkt sidhuvud med namn och utloggning, vänstermeny och innehållsytan
export default function AppShell({ children, onOpenUsers }: Props) {
  const { user, signOut } = useAuth()
  const isAdmin = user?.roles.includes('Admin') ?? false

  return (
    <div>
      <header className="app-header">
        <Brand size="small" />
        <div className="app-user">
          <span>
            {user?.fullName || user?.email} · <strong>{user?.roles.join(', ')}</strong>
          </span>
          <button className="header-btn" onClick={signOut}>
            Logga ut
          </button>
        </div>
      </header>

      <div className="app-body">
        <nav className="app-nav" aria-label="Huvudmeny">
          <button className="nav-item active" aria-current="page">
            Artiklar
          </button>

          {isAdmin && (
            <>
              <div className="nav-divider" />
              <span className="nav-label">BARA ADMIN</span>
              <button className="nav-item" onClick={onOpenUsers}>
                Användare och roller
              </button>
            </>
          )}
        </nav>

        <main className="app-main">{children}</main>
      </div>
    </div>
  )
}
