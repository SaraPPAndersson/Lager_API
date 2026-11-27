import { useState } from 'react'

// Ögonikon. Med crossed=true är ögat överstruket (lösenordet syns, klick döljer det).
function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
      <circle cx="12" cy="12" r="3" />
      {crossed && <line x1="3" y1="3" x2="21" y2="21" />}
    </svg>
  )
}

interface Props {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
}

// Lösenordsfält med en ögonknapp som visar eller döljer lösenordet
export default function PasswordInput({ id, label, value, onChange, autoComplete }: Props) {
  const [show, setShow] = useState(false)

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-wrap">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
        />
        <button
          type="button"
          className="eye"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Dölj lösenord' : 'Visa lösenord'}
          aria-pressed={show}
          title={show ? 'Dölj lösenord' : 'Visa lösenord'}
        >
          <EyeIcon crossed={show} />
        </button>
      </div>
    </div>
  )
}
