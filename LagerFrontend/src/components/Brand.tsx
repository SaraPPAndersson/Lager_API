interface Props {
  // large = på inloggningssidan, small = i sidhuvudet
  size?: 'large' | 'small'
}

// Logotyp med namn, och en TESTMILJÖ-etikett när appen körs i utveckling (npm run dev)
export default function Brand({ size = 'large' }: Props) {
  const iconSize = size === 'large' ? 32 : 26

  return (
    <div className={`brand brand-${size}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 8l9-5 9 5v8l-9 5-9-5z" />
        <path d="M3 8l9 5 9-5" />
        <path d="M12 13v8" />
      </svg>
      <span className="brand-name">LagerAPI</span>
      {import.meta.env.DEV && <span className="env-badge">TESTMILJÖ</span>}
    </div>
  )
}
