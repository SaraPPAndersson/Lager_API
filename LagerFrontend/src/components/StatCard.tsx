interface Props {
  label: string
  value: number
  // Varningsfärg på siffran, till exempel för lågt saldo
  warn?: boolean
}

// Ett statistikkort med en rubrik och en stor siffra
export default function StatCard({ label, value, warn = false }: Props) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className={warn ? 'stat-value warn' : 'stat-value'}>{value}</div>
    </div>
  )
}
