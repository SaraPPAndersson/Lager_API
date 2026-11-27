// API:et sparar tider i UTC men skickar dem utan tidszon. Utan "Z" tolkar webbläsaren dem som lokal tid
// och visar fel klockslag, så vi lägger till "Z" när tidszonen saknas.
export function formatTimestamp(value: string): string {
  const hasZone = /Z$|[+-]\d{2}:\d{2}$/.test(value)
  const date = new Date(hasZone ? value : `${value}Z`)
  return date.toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })
}
